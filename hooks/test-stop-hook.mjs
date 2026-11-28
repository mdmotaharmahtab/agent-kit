#!/usr/bin/env node
// Tests claude-stop-own-work.mjs on small fake transcripts (and, if given, a real one).
// Usage: node test-stop-hook.mjs [real-transcript.jsonl]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const hook = path.join(path.dirname(fileURLToPath(import.meta.url)), "claude-stop-own-work.mjs");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stophook-"));
const L = (s) => JSON.stringify({ x: s });
const cases = {
  "agent running -> block": [L("agentId: abcdef1234567 (internal")],
  "agent completed -> pass": [L("agentId: abcdef1234567 (internal"),
    L("<task-notification>\n<task-id>abcdef1234567</task-id>\n<status>completed</status>")],
  "completed then resumed -> block": [L("agentId: abcdef1234567 (internal"),
    L("<task-notification>\n<task-id>abcdef1234567</task-id>\n<status>completed</status>"),
    L('{"success":true,"resumedAgentId":"abcdef1234567"}')],
  "background shell running -> block": [L("Command running in background with ID: b1x2y3z4")],
  "shell killed -> pass": [L("Command running in background with ID: b1x2y3z4"),
    L("<task-id>b1x2y3z4</task-id> ... <status>killed</status>")],
  "nothing launched -> pass": [L("hello")],
  "described agent running -> block": ['{"type":"tool_use","id":"toolu_AAA1","name":"Agent","input":{"description":"Review doc 5","prompt":"x"}}',
    '{"tool_use_id":"toolu_AAA1","content":"agentId: abcdef1234567 (internal"}'],
};
// A turn that ends by asking the user something passes, even while an agent runs.
const A = (content) => JSON.stringify({ type: "assistant", message: { content } });
const U = (content) => JSON.stringify({ type: "user", message: { content } });
const launch = L("agentId: abcdef1234567 (internal");
Object.assign(cases, {
  "agent running, last text is a question -> pass": [U("do it"), launch, A([{ type: "text", text: "Done.\n\nShall I go on?" }])],
  "agent running, question in bold -> pass": [U("do it"), launch, A([{ type: "text", text: "**Is this the order you mean?**" }])],
  "agent running, wrap_up with an ask -> pass": [U("do it"), launch,
    A([{ type: "tool_use", name: "mcp__ccd_turn__wrap_up", input: { recap: "x", ask: "Go ahead?" } }]), A([{ type: "text", text: "Here is the plan." }])],
  "agent running, AskUserQuestion -> pass": [U("do it"), launch, A([{ type: "tool_use", name: "AskUserQuestion", input: {} }])],
  "agent running, last text is a statement -> block": [U("do it"), launch, A([{ type: "text", text: "Why? Because it is done." }])],
  "question asked in an earlier turn only -> block": [U("do it"), A([{ type: "text", text: "Shall I?" }]), U("yes"), launch,
    A([{ type: "text", text: "Started." }])],
  "wrap_up with no ask -> block": [U("do it"), launch, A([{ type: "tool_use", name: "mcp__ccd_turn__wrap_up", input: { recap: "x" } }]),
    A([{ type: "text", text: "All built." }])],
});
// A launch notice counts only in the result of a tool that launches tasks; one printed by a shell command is just text.
const bashUse = A([{ type: "tool_use", id: "toolu_BSH1", name: "Bash", input: { command: "head test-stop-hook.mjs", description: "Read a file" } }]);
const bashResult = (text) => U([{ type: "tool_result", tool_use_id: "toolu_BSH1", content: text }]);
Object.assign(cases, {
  "agent notice printed by a shell command -> pass": [U("do it"), bashUse, bashResult("const L = agentId: abcdef1234567 (internal")],
  "background-shell notice printed by an Agent result -> pass": [U("do it"),
    A([{ type: "tool_use", id: "toolu_AG1", name: "Agent", input: { description: "Explain", prompt: "x" } }]),
    U([{ type: "tool_result", tool_use_id: "toolu_AG1", content: "the log said: Command running in background with ID: b1x2y3z4" }]),
    A([{ type: "text", text: "Done." }])],
  "real background shell launched by Bash -> block": [U("do it"), bashUse,
    bashResult("Command running in background with ID: b9q8w7e6"), A([{ type: "text", text: "Started." }])],
});
const expectText = { "described agent running -> block": "Agent: Review doc 5" };
// Every block states its rule itself ("instead of idling") and names no rule kept in another file.
const blockText = "instead of idling", foreignRule = "global rule";
let bad = 0;
function run(file, active) {
  const r = spawnSync(process.execPath, [hook], { input: JSON.stringify({ transcript_path: file, stop_hook_active: active }), encoding: "utf8" });
  return r.stdout.includes('"decision":"block"') ? "block" : "pass";
}
for (const [name, lines] of Object.entries(cases)) {
  const f = path.join(dir, name.replace(/\W+/g, "_") + ".jsonl");
  fs.writeFileSync(f, lines.join("\n") + "\n");
  const want = name.endsWith("block") ? "block" : "pass";
  const got = run(f, false);
  const again = run(f, true);   // the second stop of a turn always passes
  let ok = got === want && again === "pass";
  if (want === "block") {
    const r = spawnSync(process.execPath, [hook], { input: JSON.stringify({ transcript_path: f }), encoding: "utf8" });
    ok = ok && r.stdout.includes(expectText[name] ?? blockText) && r.stdout.includes(blockText)
      && !r.stdout.includes(foreignRule);
  }
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: got ${got}, second stop ${again}`);
}
// The off switch lets a stop through even while an agent runs.
{
  const f = path.join(dir, "off_switch.jsonl");
  fs.writeFileSync(f, cases["agent running -> block"].join("\n") + "\n");
  for (const value of ["0", "off", "FALSE"]) {
    const r = spawnSync(process.execPath, [hook], { input: JSON.stringify({ transcript_path: f }), encoding: "utf8",
      env: { ...process.env, AGENT_KIT_STOP_HOOK: value } });
    const ok = r.status === 0 && !r.stdout.includes('"decision":"block"');
    if (!ok) bad++;
    console.log(`${ok ? "ok  " : "FAIL"} off switch AGENT_KIT_STOP_HOOK=${value} -> pass`);
  }
  const on = spawnSync(process.execPath, [hook], { input: JSON.stringify({ transcript_path: f }), encoding: "utf8",
    env: { ...process.env, AGENT_KIT_STOP_HOOK: "1" } });
  const ok = on.stdout.includes('"decision":"block"');
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} AGENT_KIT_STOP_HOOK=1 -> block`);
}
// The task folder is found by session ID even when its parent folder is not named after the project (on Windows it
// is a short hash): there, a launch with no output file is not a real task, and one with a fresh output file is.
{
  const session = `stophook-session-${process.pid}`;
  const parent = path.join(os.tmpdir(), "claude", `stophook-hash-${process.pid}`);
  const tasks = path.join(parent, session, "tasks");
  fs.mkdirSync(tasks, { recursive: true });
  const f = path.join(dir, `${session}.jsonl`);
  fs.writeFileSync(f, [U("do it"), launch, A([{ type: "text", text: "Started." }])].join("\n") + "\n");
  const without = run(f, false);
  fs.writeFileSync(path.join(tasks, "abcdef1234567.output"), "working");
  const withOutput = run(f, false);
  fs.rmSync(parent, { recursive: true, force: true });
  for (const [name, got, want] of [["task folder found by session, no output file -> pass", without, "pass"],
    ["task folder found by session, fresh output file -> block", withOutput, "block"]]) {
    const ok = got === want;
    if (!ok) bad++;
    console.log(`${ok ? "ok  " : "FAIL"} ${name}: got ${got}`);
  }
}
if (process.argv[2]) {
  const t0 = Date.now(); const got = run(process.argv[2], false);
  console.log(`real transcript: ${got} in ${Date.now() - t0} ms`);
}
fs.rmSync(dir, { recursive: true, force: true });
process.exit(bad ? 1 : 0);
