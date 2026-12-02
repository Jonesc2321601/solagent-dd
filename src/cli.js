#!/usr/bin/env node
// solagent-dd — hand it a Solana mint, get a due-diligence memo whose every
// number carries the source it came from. Missing data stays missing.

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { loadEnv, readConfig } from "./env.js";
import { investigate, verdictOf } from "./agent.js";
import { renderMemo, guardProse } from "./memo.js";
import { serveMcp } from "./mcp.js";

const USAGE = `solagent-dd — token due diligence for Solana mints

  solagent-dd <mint> [options]

Options
  --json              print the evidence bundle as JSON instead of the memo
  --out <file>        also write the memo (or the JSON) to a file
  --rpc <url>         Solana RPC to read the mint and holders from
  --prose <text>      add a narrator paragraph, then guard it against the memo
  --llm               ask an OpenAI-compatible model for the narrator paragraph
  --mcp               serve the same tools over stdio MCP instead of running once
  --quiet             do not print the per-step trace
  --version, --help

Environment (see .env.example)
  COINGECKO_API_KEY, COINGECKO_PLAN, SOLANA_RPC, HOLDER_RPC, CG_PROXY, HTTP_TIMEOUT_MS`;

const MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function parseArgs(argv) {
  const options = { json: false, llm: false, mcp: false, quiet: false, out: null, rpc: null, prose: null, help: false, version: false, mint: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") options.json = true;
    else if (arg === "--llm") options.llm = true;
    else if (arg === "--mcp") options.mcp = true;
    else if (arg === "--quiet") options.quiet = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--version") options.version = true;
    else if (arg.startsWith("--out=")) options.out = arg.slice(6);
    else if (arg === "--out") options.out = argv[++i];
    else if (arg.startsWith("--rpc=")) options.rpc = arg.slice(6);
    else if (arg === "--rpc") options.rpc = argv[++i];
    else if (arg.startsWith("--prose=")) options.prose = arg.slice(8);
    else if (arg === "--prose") options.prose = argv[++i];
    else if (arg.startsWith("-")) throw new Error(`unknown option ${arg}`);
    else if (!options.mint) options.mint = arg;
    else throw new Error(`unexpected argument ${arg}`);
  }
  return options;
}

// The narrator is an optional extra paragraph. It is never trusted: whatever it
// says is filtered against the memo before it is printed.
async function narrate(cfg, memo, seed) {
  if (!cfg.llmKey || !cfg.llmBase) return { text: "", note: "no model configured, skipping the narrator" };
  try {
    const response = await fetch(`${cfg.llmBase.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${cfg.llmKey}` },
      body: JSON.stringify({
        model: cfg.llmModel,
        temperature: 0.2,
        messages: [
          { role: "system", content: "You summarise a due-diligence memo in at most three sentences. Use only numbers that appear in the memo. No hedging, no advice, no new facts." },
          { role: "user", content: memo },
        ],
      }),
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) return { text: "", note: `model answered ${response.status}, skipping the narrator` };
    const body = await response.json();
    const raw = body && body.choices && body.choices[0] && body.choices[0].message ? body.choices[0].message.content : "";
    const guarded = guardProse(raw, memo);
    return { text: guarded.text, dropped: guarded.dropped, note: guarded.dropped.length ? `${guarded.dropped.length} sentence(s) dropped for unsupported numbers` : "" };
  } catch (err) {
    return { text: "", note: `model call failed: ${err.message}` };
  }
}

export async function main(argv = process.argv.slice(2), streams = {}) {
  const out = streams.output || process.stdout;
  const err = streams.error || process.stderr;

  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    err.write(`${error.message}\n\n${USAGE}\n`);
    return 1;
  }

  if (options.help) {
    out.write(`${USAGE}\n`);
    return 0;
  }
  if (options.version) {
    out.write("solagent-dd 0.1.0\n");
    return 0;
  }
  if (options.mcp) {
    await serveMcp({ input: streams.input, output: out });
    return 0;
  }
  if (!options.mint || !MINT_RE.test(options.mint)) {
    err.write(`usage: solagent-dd <solana mint>\n\n${USAGE}\n`);
    return 1;
  }

  loadEnv(process.cwd());
  const cfg = readConfig(process.env);
  if (options.rpc) cfg.rpc = options.rpc;

  const steps = [];
  const bundle = await investigate(cfg, options.mint, {
    onStep: (step) => {
      if (!options.quiet) {
        if (step.phase === "start") err.write(`\r\x1b[2K-> ${step.tool}: ${step.ask}`);
        else err.write(`\r\x1b[2K${step.missing ? "   " : "ok "}${step.tool}${step.missing ? ` — no data (${step.reason})` : ""}\n`);
      }
      steps.push(step);
    },
  });
  if (!options.quiet) err.write("\n");

  const verdict = verdictOf(bundle);
  const memo = renderMemo(bundle, verdict);
  bundle.verdict = verdict;
  bundle.steps = steps;

  if (options.llm) {
    const narration = await narrate(cfg, memo, options.mint);
    bundle.narration = narration;
  }
  if (options.prose) {
    const guarded = guardProse(options.prose, memo);
    bundle.narration = { text: guarded.text, dropped: guarded.dropped, note: guarded.dropped.length ? `${guarded.dropped.length} sentence(s) dropped for unsupported numbers` : "" };
  }

  const body = options.json
    ? JSON.stringify({ mint: bundle.mint, measured: bundle.measured, missing: bundle.missing, verdict, evidence: bundle.evidence, narration: bundle.narration || null }, null, 2)
    : memo + (bundle.narration && bundle.narration.text ? `\n\n## Summary\n\n${bundle.narration.text}\n` : "") +
      (bundle.narration && bundle.narration.note ? `\n(${bundle.narration.note})\n` : "");

  if (options.out) {
    const { writeFileSync } = await import("node:fs");
    writeFileSync(options.out, body, "utf8");
  }
  out.write(body.endsWith("\n") ? body : `${body}\n`);

  // Nothing measured at all is a failure, not a clean bill of health.
  return bundle.measured === 0 ? 2 : 0;
}

const invokedDirectly = process.argv[1] != null && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  main().then((code) => { process.exitCode = code; }).catch((error) => {
    process.stderr.write(`solagent-dd: ${error.message}\n`);
    process.exitCode = 2;
  });
}

export { readFileSync };