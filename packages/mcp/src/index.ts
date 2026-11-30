#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadDevices } from "@second-wind/registry/load";
import { createServer } from "./server.js";

// Standard output carries the protocol. Everything else goes to standard error.
try {
  const server = createServer(loadDevices().values());
  await server.connect(new StdioServerTransport());
} catch (err) {
  const reason = err instanceof Error ? err.message : String(err);
  console.error(`Second Wind could not start. Its device files could not be read. ${reason}`);
  process.exit(1);
}
