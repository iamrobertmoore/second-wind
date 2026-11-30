# Requirements: mcp-server

The MCP server in `packages/mcp` lets Kiro ask the registry and the rules engine about a device. It follows `tech.md`, `fit-rules.md` and `safety.md`. The model proposes; the rules decide, so the server only looks things up and passes the rules engine's answer on.

## User story

As the owner of an unsupported device, I want to ask Kiro whether a part fits my exact unit, so that I get an answer from the rules and the manual page behind it, not a guess.

## Glossary

- **Tool**: one callable function the server offers to Kiro.
- **Registry**: the device files in `packages/registry/devices`, loaded and validated by `@second-wind/registry`.
- **Rules view**: the registry's `rulesView` of a device. It leaves out every fact marked UNVERIFIED.
- **Verdict**: the rules engine's `Verdict`, with `fits`, `does_not_fit` or `unknown`.
- **Citation**: manual reference, page, URL and an optional short quote. The field for the manual reference is `manual`, the same as in `packages/rules`.
- **Owner message**: plain English for a person who owns the device, with no jargon and no stack traces.

## Requirements

### R1. Server
1. The package SHALL provide an MCP server named `second-wind` that talks over stdio, built on `@modelcontextprotocol/sdk`.
2. The server SHALL offer exactly four tools: `lookup_variant`, `list_parts`, `check_fit` and `cite_manual`.
3. Importing the server module SHALL NOT start the transport. A separate entry point SHALL start it.
4. The server SHALL write nothing to standard output except protocol messages. Start-up problems SHALL go to standard error.
5. IF the registry cannot be loaded, THEN the entry point SHALL print an owner message to standard error and exit with a non-zero code.

### R2. Registry access
1. The server SHALL read devices through `@second-wind/registry` and SHALL NOT change any registry or rules file.
2. The server SHALL find a device by make and model after removing case, spaces and hyphens, using the rules engine's `normaliseKey`. So "pioneer" and "PL225" find Pioneer PL-225.
3. The server SHALL only offer facts from the rules view. A fact marked UNVERIFIED SHALL NOT be returned as a fact, and SHALL NOT reach the rules engine.
4. The server SHALL convert registry data into the rules engine's `Device`, `Variant` and `Part` types without adding any fact the registry does not hold.

### R3. `lookup_variant(make, model, type_code)`
1. WHEN the type is in the registry for that model, the tool SHALL return the variant (type code, supply range, markets) with its citation.
2. WHEN the type is not in the registry, the tool SHALL return the status `type_not_in_registry` and the known types for that model, each with its markets and citation.
3. WHEN the type exists only as an UNVERIFIED fact, the tool SHALL return `type_not_in_registry`, SHALL name the type as not yet confirmed against its manual page, and SHALL NOT return its data.
4. WHEN the device is not in the registry, the tool SHALL return the status `device_not_in_registry` and the list of known devices.
5. The tool SHALL compare type codes after removing case, spaces and hyphens, and in no other way.

### R4. `list_parts(make, model, description?)`
1. The tool SHALL return the parts from the manual's parts list for that model: part number, description, the `safety_critical` flag and the citation.
2. WHEN `description` is given, the tool SHALL return only parts whose description contains every word of it, ignoring case. IF none match, THEN it SHALL return no parts, say so, and list every part number and description the manual has.
3. FOR each safety-critical part, the tool SHALL add a note: replace it only with the exact listed part, and only by a qualified technician.
4. WHEN the device is not in the registry, the tool SHALL return `device_not_in_registry` and the known devices.
5. WHEN the manual lists no part for a known device, the tool SHALL return an empty list and say so.

### R5. `check_fit(make, model, type_code, candidate)`
1. The tool SHALL build the fit context from the registry device, the variant resolved by the rules engine's `resolveVariant` from the printed `type_code`, the manual part, and the candidate's claims, and SHALL call the rules engine's `decide`.
2. The tool SHALL return the rules engine's `Verdict` unchanged: the verdict, every check including skipped ones, the variant resolution and `requiresTechnician`. The server SHALL NOT compute, adjust, reorder, add or remove any verdict or check.
3. The candidate SHALL name the part it is meant to replace in `candidate.part`, as a part number or a description from the parts list. The server SHALL match it to exactly one listed part.
4. IF `candidate.part` is missing, matches no listed part, or matches more than one, THEN the tool SHALL return an error that lists the manual's parts, and SHALL NOT guess.
5. WHEN the manual lists no part for the device, `candidate.part` MAY be left out, and the rules engine SHALL run without a part.
6. WHEN the `type_code` is not in the variant table, the tool SHALL still return the rules engine's verdict (which is not `fits`) and SHALL add the known types.
7. WHEN `requiresTechnician` is true, the tool SHALL add a note that a qualified technician is required and that the part is only replaced with the exact listed part.
8. The tool SHALL NOT describe any part as recommended or safe to order. WHEN the verdict is not `fits`, the tool SHALL add no wording that suggests ordering.
9. WHEN the device is not in the registry, the tool SHALL return `device_not_in_registry`, the known devices and no verdict.

### R6. `cite_manual(make, model, topic)`
1. The tool SHALL return the citations the registry holds for the topic: manual reference, page, URL, and the quote and section where the registry has them.
2. The tool SHALL understand these topics, ignoring case: `variant table` (the variant citations), `parts list` (the part citations) and `supply source` (the supply source citation).
3. WHEN the topic is not one of those but names a part, by part number or by any word of its description (for example "belt fitting" names the belt), the tool SHALL return the parts list citation of each matching part, with a line saying what the citation is.
4. WHEN nothing matches, the tool SHALL return the status `topic_not_in_registry` and the topics it can cite for that model.
5. The tool SHALL NOT invent a page, a URL or a quote. A topic with no verified citation SHALL be reported as not in the registry.

### R7. Input validation
1. Every tool SHALL declare its input with a schema, so Kiro sees each field, its type and a one-line description.
2. IF a required text field is missing, blank or not text, THEN the tool SHALL return an error that says which field to fill in and gives an example, for example: "Say which make the device is, for example Pioneer."
3. IF a number in a candidate claim is not a finite number, or a rated range has a minimum above its maximum, THEN the tool SHALL return an error that names the claim in plain words.
4. An error SHALL be returned as a tool error (`isError: true`), not as a thrown exception.
5. Error messages SHALL use owner language: no schema paths, no stack traces, no words such as "payload" or "undefined".
6. A tool SHALL NOT change any state. Calling it twice with the same input SHALL return the same result.

### R8. Safety
1. The server SHALL NOT return any text that guides opening a sealed power supply, working on mains wiring, replacing a mains cord or plug, or soldering on the mains side.
2. FOR a safety-critical part (for example the AC power cord PDG1012), the tool output SHALL say "This repair needs a qualified technician."
3. The server SHALL NOT suggest running a device on a supply its plate does not list.
4. WHEN a verdict is `unknown`, the server SHALL leave the rules engine's own explanation of the missing evidence in place and SHALL NOT replace it.

### R9. Tests
1. The tests SHALL call each tool through the SDK's in-memory transport, with a real SDK client.
2. The tests SHALL cover each tool's found case, each not-found case, and input errors.
3. The tests SHALL show, on the PL-225 seed data, that a generic 195 mm belt is `does_not_fit` and cites ARP1552 page 6, and that a belt claiming PEB1060 with a 220 to 240 V rating is `fits`.
4. One property test SHALL show that for any candidate claims, the tool's verdict equals the rules engine's `decide` called directly, so the server never decides fit itself.
5. A test SHALL show that the server lists exactly the four tools and is named `second-wind`.

### R10. Kiro configuration
1. The file `.kiro/settings/mcp.json` SHALL declare the `second-wind` server so Kiro in this repository starts it over stdio from the built entry point.
2. The four tools only read data, so the entry MAY list them under `autoApprove`.
3. The README SHALL say that `npm run build` must run before Kiro can start the server.

## Seed examples (real data)

- Pioneer PL-225, type WB: AC 220 to 240 V, United Kingdom (ARP1722, page 2).
- The belt is PEB1060, parts list item 6 (ARP1552, page 6). The AC power cord PDG1012 is safety-critical.
- "Will a generic 195 mm belt fit a Pioneer PL-225 type WB?" gives `does_not_fit` on the identity rule, citing ARP1552.
- Sony PS-LX45P is "Supplied from the HST-D3 or HST-D4" (service manual, page 1), so `check_fit` returns `does_not_fit` for a standalone revival.
- Sony PS-LX56 has only UNVERIFIED facts, so none of them is offered.

## Out of scope

Reading the plate photo, the elimination path for plates with no printed type code (the tool takes the printed `type_code`), writing repair specs, the web app, and any change to `packages/rules` or `packages/registry`.
