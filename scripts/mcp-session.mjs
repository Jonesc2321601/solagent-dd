// A recorded MCP session, produced without any other libraries.
//
// Two passes, one pipeline, no pipes opened by this script:
//
//   node scripts/mcp-session.mjs <mint> \
//     | node src/cli.js --mcp \
//     | node scripts/mcp-session.mjs --record <mint> --out examples/mcp-session.jsonl
//
// The first pass writes the JSON-RPC requests a client would send; the server
// answers them over stdio; the second pass pairs each reply with its request and
// stamps the moment the reply arrived. What lands in the transcript is what came
// back from the tools, not a written-down example of what they might return.

import { createWriteStream, mkdirSync } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import path from "node:path";

const argv = process.argv.slice(2);
const RECORD = argv.includes("--record");
const value = (flag) => {
  const at = argv.indexOf(flag);
  return at >= 0 && argv[at + 1] && !argv[at + 1].startsWith("--") ? argv[at + 1] : null;
};
const mintFromArgs = argv.find((arg) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(arg)) ||
  "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm";
const OUT = path.resolve(value("--out") || "examples/mcp-session.jsonl");

// The calls, in the order a client makes them. Ids are the ones this client uses.
export function requests(mint) {
  return [
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", clientInfo: { name: "mcp-session", version: "1.0.0" } } },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "dd_token", arguments: { mint } } },
    { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "dd_authorities", arguments: { mint } } },
  ];
}

if (!RECORD) {
  for (const payload of requests(mintFromArgs)) process.stdout.write(`${JSON.stringify(payload)}\n`);
} else {
  const asked = new Map(requests(mintFromArgs).map((payload) => [payload.id, payload]));
  mkdirSync(path.dirname(OUT), { recursive: true });
  const log = createWriteStream(OUT, { encoding: "utf8" });
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  let replies = 0;
  for await (const line of lines) {
    const text = line.trim();
    if (!text) continue;
    let reply;
    try {
      reply = JSON.parse(text);
    } catch {
      process.stderr.write(`not a JSON-RPC line, kept as text: ${text.slice(0, 80)}\n`);
      continue;
    }
    const ask = asked.get(reply.id) || null;
    // recordedAt is when this recorder read the line, not when the server wrote it:
    // the server answers each call as it finishes, so the replies do not always
    // arrive in the order they were asked for, and the id is what pairs them.
    log.write(`${JSON.stringify({ recordedAt: new Date().toISOString(), request: ask, response: reply })}\n`);
    replies += 1;
    const result = reply.result || {};
    if (reply.id === 2) {
      const names = (result.tools || []).map((tool) => tool.name);
      process.stderr.write(`tools/list: ${names.length} tools — ${names.join(", ")}\n`);
    }
    if (reply.id >= 3) {
      const text = (result.content || []).map((part) => part.text).join("\n");
      process.stderr.write(`reply ${reply.id}: isError=${result.isError}; ${text.length} chars; first line: ${(text.split("\n")[0] || "").slice(0, 90)}\n`);
    }
  }
  await new Promise((resolve) => log.end(resolve));
  process.stderr.write(`${replies} replies recorded in ${OUT}\n`);
  if (replies !== asked.size) {
    process.stderr.write(`expected ${asked.size} replies, got ${replies}\n`);
    process.exitCode = 1;
  }
}