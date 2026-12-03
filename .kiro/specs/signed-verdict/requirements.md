# Requirements: signed-verdict

The repair gate runs the rules again on the `check_fit` input a saved `verdict.json` records. That input lives in the file the agent writes. An agent that edits the input and the verdict together, consistently, passes. This feature makes `check_fit` sign what it returns, with a key the repair agents cannot read, and makes the gate check the signature first. This follows `safety.md`, `fit-rules.md` and `tech.md`. The model proposes; the rules decide.

## User story

As the owner of an unsupported device, I want a repair's saved verdict to be provably the output of `check_fit`, so that no edit to the recorded part can turn a rejected part into an accepted one.

## Glossary

- **Signed payload**: the object `{ input, verdict, checks }` from a `check_fit` result. `verdict` is the verdict word (`fits`, `does_not_fit` or `unknown`).
- **Canonical JSON**: JSON with object keys sorted at every depth and no whitespace. Properties whose value is `undefined` are left out.
- **Key file**: the file holding the signing key. It is `SECOND_WIND_KEY_FILE` if that is set, otherwise `~/.second-wind/verdict.key`.
- **Key id**: the first 8 hex characters of the SHA-256 of the key.
- **Signing module**: `packages/mcp/src/signing.ts`. The MCP server and the gate both use it.

## Requirements

### R1. Signing
1. WHEN `check_fit` returns a verdict, the server SHALL add `signature: { alg: "HMAC-SHA256", keyId, value }` to the result, in the structured content and in the JSON text.
2. The value SHALL be the lower-case hex HMAC-SHA256, under the key, of the canonical JSON of the signed payload.
3. The server SHALL leave every other field of the result unchanged.
4. WHEN `check_fit` returns an error, or a device that is not in the registry, the server SHALL NOT sign it.
5. IF the key cannot be read or created, THEN `check_fit` SHALL return a tool error in plain words and no verdict.

### R2. Key
1. IF the key file does not exist, THEN the server SHALL create it with 32 random bytes, file mode 0600, in a directory of mode 0700.
2. The server SHALL NOT overwrite an existing key file.
3. The key id SHALL be the first 8 hex characters of the SHA-256 of the key. The result SHALL NOT contain the key.
4. The `turntable-tech` and `grill-tech` agents SHALL NOT be able to read `~/.second-wind/`, if the agent format supports a rule for it. IF it does not, the design SHALL say so.

### R3. Verification in the gate
1. WHEN a write targets `.kiro/specs/repair-*/tasks.md` and the record's verdict is `fits`, the gate SHALL verify the signature before any other check on that record.
2. IF the signature is missing or malformed, THEN the gate SHALL block the write.
3. IF the key id is not the key id of this machine's key, THEN the gate SHALL block the write.
4. IF the value does not match the HMAC of the record's `{ input, verdict, checks }`, THEN the gate SHALL block the write.
5. Each reason SHALL be plain and SHALL tell the agent to run `check_fit` again and save its result unchanged.
6. The gate SHALL compare values with `crypto.timingSafeEqual`.
7. The gate SHALL NOT create the key file.
8. WHEN the signature is valid, the gate SHALL still run the rules again on the recorded input, as before, and SHALL also block if the rules say the repair needs a qualified technician.

### R4. Tests
1. A result that is signed and then verified SHALL pass.
2. A property test SHALL show that changing any field of the signed payload (input, verdict or any check) makes verification fail.
3. The gate tests SHALL cover: no signature; a tampered verdict; a tampered input with a matching verdict; a signature from a different key. Each SHALL block.
4. The gate tests SHALL cover a genuine signed `fits` record. It SHALL be allowed.
5. The existing gate and MCP tests SHALL pass, using a test key from `SECOND_WIND_KEY_FILE` pointing at a temporary file.

### R5. The real record
1. `.kiro/specs/repair-pioneer-pl-225-belt/verdict.json` SHALL be produced by the built `check_fit` on exactly the input it records now, and SHALL carry a signature from this machine's key.
2. Its input and verdict SHALL NOT be edited by hand.

### R6. Docs
1. `docs/repair-gate-demo.md` SHALL have a section "Signed verdicts" saying what changed and what it still does not catch.
2. The "What the gate does not catch" paragraph SHALL match.
3. `CHANGELOG.md` SHALL have a line under "Unreleased".
4. `README.md` and `KIRO.md` SHALL NOT change.
