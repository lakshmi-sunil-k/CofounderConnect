/**
 * Minimal MCP stdio client for the Backenly server.
 *
 * Exists because the MCP tools are only wired into an agent session at startup;
 * driving the same server over stdio gives the identical tool surface without
 * waiting for a restart. Newline-delimited JSON-RPC 2.0 over the child's stdio.
 */

import { spawn } from "node:child_process";

export function connect({ projectId, key, timeoutMs = 120000 }) {
  const child = spawn(
    "npx.cmd",
    ["-y", "@backenly/mcp-server", "--project", projectId, "--key", key],
    { stdio: ["pipe", "pipe", "pipe"], shell: true },
  );

  const pending = new Map();
  let nextId = 1;
  let buffer = "";
  let stderr = "";

  child.stdout.on("data", (chunk) => {
    buffer += chunk.toString();
    let index;
    while ((index = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, index).trim();
      buffer = buffer.slice(index + 1);
      if (!line) continue;
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        continue;
      }
      const resolver = message.id != null ? pending.get(message.id) : null;
      if (resolver) {
        pending.delete(message.id);
        resolver(message);
      }
    }
  });

  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });

  child.on("exit", (code) => {
    for (const [, resolve] of pending) {
      resolve({ error: { message: `server exited (${code}): ${stderr.trim()}` } });
    }
    pending.clear();
  });

  function request(method, params) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`timeout waiting for ${method}`));
      }, timeoutMs);
      pending.set(id, (message) => {
        clearTimeout(timer);
        resolve(message);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }

  function notify(method, params) {
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n");
  }

  return {
    async init() {
      const result = await request("initialize", {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "cofounderconnect-provision", version: "1.0.0" },
      });
      notify("notifications/initialized", {});
      return result.result;
    },

    async tools() {
      const result = await request("tools/list", {});
      return result.result?.tools ?? [];
    },

    /** Returns the tool's text content joined, throwing on transport errors. */
    async call(name, args = {}) {
      const message = await request("tools/call", { name, arguments: args });
      if (message.error) throw new Error(`${name}: ${JSON.stringify(message.error)}`);
      const content = message.result?.content ?? [];
      const text = content
        .map((part) => (part.type === "text" ? part.text : JSON.stringify(part)))
        .join("\n");
      return { text, isError: Boolean(message.result?.isError) };
    },

    close() {
      child.kill();
    },
  };
}
