import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Device } from "@second-wind/registry";
import { Catalogue } from "./catalogue.js";
import { registerCheckFit } from "./tools/check-fit.js";
import { registerCiteManual } from "./tools/cite-manual.js";
import { registerListParts } from "./tools/list-parts.js";
import { registerLookupVariant } from "./tools/lookup-variant.js";

export const SERVER_NAME = "second-wind";

/**
 * Builds the server with its four tools. It does not connect to anything.
 * The server looks facts up and passes the rules engine's answer on. It never decides fit.
 */
export function createServer(devices: Iterable<Device>): McpServer {
  const catalogue = new Catalogue(devices);
  const server = new McpServer({ name: SERVER_NAME, version: "0.0.0" });
  registerLookupVariant(server, catalogue);
  registerListParts(server, catalogue);
  registerCheckFit(server, catalogue);
  registerCiteManual(server, catalogue);
  return server;
}
