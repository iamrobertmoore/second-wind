# Second Wind power

Photograph the rating plate on an old device. Second Wind finds the exact variant, checks by explicit rules whether a replacement part fits, and writes the repair as a Kiro spec you can follow.

The power holds the `second-wind` MCP server entry and four skills:

| Skill | What it does |
| --- | --- |
| `identify-variant` | Reads the plate and confirms the variant against the manual's variant table. |
| `check-fit` | Calls `check_fit` for each candidate part and explains each check with its citation. |
| `write-repair-spec` | Writes `.kiro/specs/repair-<make>-<model>-<part>/` with requirements, design and tasks. |
| `add-device-family` | Adds a device to the registry, and a custom agent, from a service manual. |

## Judge path

Target: under five minutes from clone to a written repair spec. The step times have not been measured.

1. Clone and build. The server is built from source, so this step is needed once.

   ```
   git clone <repository-url> second-wind
   cd second-wind
   npm ci
   npm run build
   ```

2. Install the power.

   ```
   kiro-cli powers install ./power
   ```

3. Open the `second-wind` folder in Kiro. Give Kiro the example plate: drop `examples/plates/pioneer-pl-225-wb.jpg` into the chat.

   There is no photo in the repository yet. Supply your own photo of a plate at that path, or paste the plate fields from `packages/registry/cases/case-pioneer-pl-225-unit-1.json` (the `plate.printed` block) instead.

4. Ask: "Will a generic 195 mm belt fit this turntable? And a belt that says PEB1060?"

5. Kiro should say the plate prints no type letters, infer type WB in two steps, reject the generic belt by the `identity` rule (manual ARP1552, page 6), accept the PL-225 belt, then write `.kiro/specs/repair-pioneer-pl-225-belt/`. Its `tasks.md` starts with "Unplug the device from the mains."

6. To remove the power: `kiro-cli powers uninstall second-wind`.

Without Kiro, the same repair spec comes from the tests: `npx vitest run scripts/test/repair-spec.test.ts`.

## Safety

Every repair spec starts with unplugging the device. Second Wind never guides work on a sealed power supply, mains wiring, a mains cord or plug. It never recommends a part whose verdict is not `fits`. A verdict of `unknown` means evidence is missing: photograph the rating plate.

## How the server is found

`mcp.json` runs `packages/mcp/dist/index.js` from the git root of the folder Kiro starts the server in. Install behaviour was tested with `kiro-cli` on one machine:

- `kiro-cli powers install ./power` printed `Installed power "second-wind"`. It copied the whole `power/` folder to `~/.kiro/powers/installed/second-wind/` and recorded the name in `~/.kiro/powers/installed.json`. It copied `mcp.json` unchanged, so the install does not turn a relative path into an absolute one.
- The command in `mcp.json` was started by hand from the repository root over stdio and listed the four tools.
- Not tested: whether Kiro starts the server with the open workspace as its working directory. If it does not, the server does not start. Fix: add the server to `.kiro/settings/mcp.json`, which uses `node packages/mcp/dist/index.js` relative to the workspace.
- `kiro-cli powers list` was not permitted in the build session, so the listing of the installed power was checked only by the files above.

## Tests

`npx vitest run power scripts` checks `plugin.json` against `power/schema/plugin.schema.json`, the front matter of each skill, and the generated PL-225 repair spec.

`power/schema/plugin.schema.json` is a local schema with only the constraints this repository relies on. The official schema at the `$schema` URL could not be fetched when this was written, so `plugin.json` has not been checked against it.
