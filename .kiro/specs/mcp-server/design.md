# Design: mcp-server

A thin stdio server in `packages/mcp`. It loads the registry, adapts it to the rules engine's types, and calls the rules engine. It holds no fit logic.

## Layout

```
packages/mcp/
  src/
    server.ts          createServer(devices?) -> McpServer, registers the four tools
    index.ts           entry point: loads the registry, connects stdio
    catalogue.ts       finds devices; adapts registry data to rules types; part matching
    result.ts          ok(data) and fail(message): tool result helpers
    schemas.ts         zod input shapes and owner-language messages
    tools/
      lookup-variant.ts
      list-parts.ts
      check-fit.ts
      cite-manual.ts
  test/
    tools.test.ts          each tool through the in-memory transport
    check-fit.property.test.ts   the server never decides fit
  tsconfig.json        build: rootDir src
  tsconfig.test.json   typecheck: src and test
```

## Choices

- **SDK**: `@modelcontextprotocol/sdk` 1.x, `McpServer.registerTool` with zod input shapes. `zod` is declared as a dependency because the code imports it. Workspace dependencies: `@second-wind/rules` and `@second-wind/registry`.
- **Registry loading**: `@second-wind/registry/load` (Node only) reads the folders once at start. `createServer(devices)` takes the loaded map, so tests can pass the same real data or a variation of it. The default is `loadDevices()`.
- **Adapter**: the registry and the rules engine use different shapes. `catalogue.ts` maps `RulesDevice` to the rules `Device`:
  - variant `type` to `typeCode`; `supply.vMin`/`vMax` or the outer span of `supply.ranges` to `supplyVolts`; `supply.ranges` to `supplyRanges` when there is more than one; `supply.hz` to `frequencyHz`; `destination` to `markets`.
  - citation `page` (number) to a string.
  - `supplySource.kind === "supplied_from"` to `suppliedFrom`.
  - Part `connector` and `dimensions` are not in the registry, so they stay unset and those rules report `skipped`.
  - `sharedModels` is not in the registry, so it stays unset. The PL-225 manual's pointer to the PL-223 manual (ARP1552) is only a note in the device file, and the adapter does not parse notes. A listing that claims only PL-223 is therefore rejected until the registry gains a cited field for it. This errs on the safe side.
- **Raw and rules views**: `rulesView` drops UNVERIFIED facts. The catalogue keeps both views so `lookup_variant` can say "known but not confirmed" without returning the data.
- **Results**: each tool returns `structuredContent` (the data object) and the same data as JSON text in `content`, so clients that read only text see it too. No `outputSchema`, so the rules engine's `Verdict` is passed on exactly as it is. Errors use `isError: true` and one plain sentence.
- **Validation**: the zod shapes in `schemas.ts` carry the owner-language messages. `defineInput` builds two schemas from one definition. The SDK is given a permissive one that publishes the same field types, descriptions and required list to Kiro, so the SDK never rejects input and never adds its own wording ("Input validation error", schema paths). The handler then checks the input with the typed schema and returns `fail(...)` with the message sentences only. Checks that need the registry (unknown part, ambiguous part) also return `fail(...)`.
- **Matching**: devices, type codes and part numbers use `normaliseKey` from the rules package. Part descriptions match by words, ignoring case. Nothing else is fuzzy.
- **Purity of the verdict**: `check-fit.ts` builds a `FitContext` and returns `decide(ctx)` as `verdict`. It never reads a check result.

## Tool results

All results carry a `status`.

`lookup_variant`

```ts
{ status: "found"; device: { make; model }; variant: Variant }                 // rules Variant, with citation
{ status: "type_not_in_registry"; device; type_code; message; known_types: { type_code; markets; citation }[]; unverified_types?: string[] }
{ status: "device_not_in_registry"; message; known_devices: string[] }
```

`list_parts`

```ts
{ status: "ok"; device; parts: { part_number; description; safety_critical; citation; note? }[]; message? }
{ status: "no_match"; device; parts: []; message; all_parts: { part_number; description }[] }
{ status: "device_not_in_registry"; ... }
```

`check_fit`

```ts
{ status: "checked"; device; part?: { part_number; description; safety_critical };
  verdict: Verdict;                 // unchanged from decide()
  notes: string[];                  // technician note; known types when type_code was not found
  known_types?: string[] }
{ status: "device_not_in_registry"; ... }
```

Candidate input (all claims optional, snake_case like the tool fields):

```ts
{ part?: string;                     // part number or description from the parts list
  models?: string[]; part_numbers?: string[];
  rated_volts?: { min: number; max: number };
  connector?: { type: string; pins?: number };
  dimensions?: { name: string; value: number }[] }
```

The adapter maps this to `Candidate.claims` (`part_numbers` to `partNumbers`, `rated_volts` to `ratedVolts`).

`cite_manual`

```ts
{ status: "found"; device; topic; citations: { about: string; manual; page; url; quote?; section? }[] }
{ status: "topic_not_in_registry"; device; topic; message; topics: string[] }
{ status: "device_not_in_registry"; ... }
```

Topic resolution, in order: exact (case-insensitive, trimmed) `variant table`, `parts list`, `supply source`; then parts whose number (normalised) equals the topic or whose description shares a word with it. "belt fitting" finds the belt through the word "belt", and the citation is the parts list entry for PEB1060 (ARP1552, page 6). The registry holds no verified page for the step-by-step "attaching the belt" instructions (the operating instructions URL is marked as not yet confirmed), so the tool does not cite one. Adding it needs a registry change, in its own spec.

## Part matching for `check_fit`

1. A normalised part number equal to `candidate.part`: that part.
2. Otherwise parts whose description contains every word of `candidate.part`.
3. Exactly one: use it. None or several: fail with the parts listed. The manual's parts list is the only source of "which part".

## Kiro entry

`.kiro/settings/mcp.json`:

```json
{
  "mcpServers": {
    "second-wind": {
      "command": "node",
      "args": ["packages/mcp/dist/index.js"],
      "autoApprove": ["lookup_variant", "list_parts", "check_fit", "cite_manual"]
    }
  }
}
```

It needs `npm run build` first. `dist/` is not committed.

## Known gaps

- The tool takes a printed `type_code`. The PL-225 plate prints none, so the two-step inference (`resolveVariant` with the plate evidence) is not reachable through `check_fit` yet. A later spec can add optional plate evidence fields. Until then, `lookup_variant` shows the owner the type table.
- CI runs typecheck, lint and test without a build. This package imports the built `dist` of `packages/rules` and `packages/registry`, so CI needs an `npm run build` step before typecheck. The registry's own tests avoid this by importing source.
