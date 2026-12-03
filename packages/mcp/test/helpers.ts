import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { Device } from "@second-wind/registry";
import { loadDevices } from "@second-wind/registry/load";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "../src/server.js";

// check_fit signs with a key file. Tests use a temporary one, never the key in the home folder.
const keyDir = mkdtempSync(join(tmpdir(), "second-wind-key-"));
process.env["SECOND_WIND_KEY_FILE"] = join(keyDir, "verdict.key");
process.on("exit", () => rmSync(keyDir, { recursive: true, force: true }));

// Tests read nested fields freely, so the data is loosely typed on purpose.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Reply = { isError: boolean; text: string; data: Record<string, any> };

/** Starts the real server and a real SDK client, joined by the in-memory transport. */
export async function connect(devices: Iterable<Device> = loadDevices().values()) {
  const server = createServer(devices);
  const client = new Client({ name: "test-client", version: "0.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);

  async function call(name: string, args: Record<string, unknown>): Promise<Reply> {
    const result = await client.callTool({ name, arguments: args });
    const first = (result.content as { type: string; text?: string }[])[0];
    return {
      isError: result.isError === true,
      text: first?.text ?? "",
      data: (result.structuredContent ?? {}) as Reply["data"],
    };
  }

  return { client, call, close: () => client.close() };
}
