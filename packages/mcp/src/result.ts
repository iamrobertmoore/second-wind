import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

/** A normal answer. The data is sent as structured content and as the same JSON text. */
export function ok(data: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
  };
}

/** A tool error: one plain sentence for the owner. */
export function fail(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

/** The answer when the make and model are not in the registry. No verdict, no data. */
export function deviceNotInRegistry(make: string, model: string, known: string[]): CallToolResult {
  return ok({
    status: "device_not_in_registry",
    message: `${make.trim()} ${model.trim()} is not in the registry yet. The devices it knows are: ${known.join(", ")}.`,
    known_devices: known,
  });
}
