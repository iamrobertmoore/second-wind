# Requirements: registry

Store device facts and repair cases as JSON, each fact with its evidence, checked by a schema.

## User story

As a maintainer, I want device and case files that a schema validates, so that the rules engine only ever sees facts with a citation.

## Requirements

### R1. Device schema
1. `packages/registry/schema/device.schema.json` is a JSON Schema (draft 2020-12) for device files.
2. A device has `make`, `model` and `family` (for example "turntable").
3. `manuals` lists each manual with `ref`, `url` and `pages`. `title` is optional because some seed manuals have none.
4. `variants` lists each variant with `type`, `supply`, `destination` and `citation`. `supply` is either one range (`vMin`, `vMax`) or a list of `ranges`, with `ac` and an optional `hz`.
5. `parts` lists each part with `partNumber`, `description`, `safetyCritical` and `citation`.
6. `supplySource` is `standalone`, or `supplied_from` with a non-empty list of `units`, and carries a `citation`.

### R2. Citations
1. A citation has `manual`, `page` and `url`. It may have `section` and `quote`.
2. The schema rejects any variant, part or supply source that has no citation.
3. The only exception is a fact marked UNVERIFIED (a `status` that starts with "UNVERIFIED", on the fact or on its citation). It may lack a citation, or have a null page.
4. A null page is rejected unless the citation is marked UNVERIFIED.

### R3. Case schema
1. `packages/registry/schema/case.schema.json` is a JSON Schema for case files.
2. A case has `case`, `device`, `plate`, `variant_inference`, `observed` and `candidate_parts`.
3. `plate` holds the printed readings and `type_code_printed`.
4. `variant_inference` holds `candidates`, ordered `steps` (each with `evidence`, `eliminates`, `because`), `result` and `status`.
5. `candidate_parts` lists each part with `id`, `listing`, and `claims` (`models` and `part_numbers`).

### R4. Seed data
1. The three device files move from `packages/registry/seed/` to `packages/registry/devices/`.
2. The case file moves to `packages/registry/cases/`.
3. `packages/registry/seed/` is deleted.
4. Every fact keeps its exact value. No fact is added. UNVERIFIED facts keep their status.

### R5. Loader
1. `loadDevices` and `loadCases` read every `.json` file in their folder and validate it against its schema.
2. An invalid file raises an error that names the file and the failing path.
3. `rulesView(device)` returns the device without any UNVERIFIED fact. The rules engine only receives this view.
4. The loader does not import `packages/rules`.

### R6. Tests
1. A test loads every device and case file and fails if any is invalid.
2. Tests show the schema rejects a variant, a part and a supply source without a citation.
3. A test shows `rulesView` removes the UNVERIFIED Sony PS-LX56 variant and supply source.
4. A test shows the Sony PS-LX45P is `supplied_from` HST-D3 and HST-D4.

## Out of scope
The rules engine, the MCP tools, the web app, and adding new facts or devices.
