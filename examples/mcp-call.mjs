// A worked example of using solagent-dd as an MCP server from another agent.
//
// It speaks the same JSON-RPC over stdio that any MCP client would: initialize,
// list the tools, then call two of them. Nothing here is solagent-dd specific
// except the two tool names, so the same shape works in a real agent loop.
//
// Run: node examples/mcp-call.mjs <mint>

import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const MINT = process.argv[2] || "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm";
const here = path.dirname(fileURLToPath(import.meta.url));
const entry = path.join(here, "..", "src", "cli.js");

const server = spawn(process.execPath, [entry, "--mcp"], { stdio: ["pipe", "pipe", "inherit"] });

let buffer = "";
const pending = new Map();

server.stdout.on("data", (chunk) => {
  buffer += chunk.toString("utf8");
  let index;
  while ((index = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, index).trim();
    buffer = buffer.slice(index + 1);
    if (!line) continue;
    const reply = JSON.parse(line);
    const waiter = pending.get(reply.id);
    if (waiter) {
      pending.delete(reply.id);
      waiter(reply);
    }
  }
});

let nextId = 1;
function request(method, params) {
  const id = nextId++;
  const payload = { jsonrpc: "2.0", id, method };
  if (params) payload.params = params;
  server.stdin.write(`${JSON.stringify(payload)}\n`);
  return new Promise((resolve) => pending.set(id, resolve));
}

function callTool(name, args) {
  return request("tools/call", { name, arguments: args });
}

const init = await request("initialize");
console.log("server:", init.result.serverInfo.name, init.result.serverInfo.version);

const listed = await request("tools/list");
console.log("tools:", listed.result.tools.map((tool) => tool.name).join(", "));

for (const [name, args] of [["dd_pools", { mint: MINT }], ["dd_flow", { mint: MINT }]]) {
  const reply = await callTool(name, args);
  const text = reply.result.content.map((part) => part.text).join("\n");
  console.log(`\n${name} (isError=${reply.result.isError}):`);
  console.log(text.split("\n").slice(0, 8).join("\n"));
}

server.stdin.end();
const code = await new Promise((resolve) => server.on("exit", resolve));
console.log("\nserver exited", code);