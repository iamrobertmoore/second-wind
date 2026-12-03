# Design: signed-verdict

## Layout

```
packages/mcp/src/signing.ts        canonical JSON, key file, sign, verify (Node only)
packages/mcp/src/tools/check-fit.ts   signCheckFit wraps the result in the registered tool
scripts/repair-gate.mjs            imports the built signing module, verifies first
packages/mcp/test/signing.test.ts  sign and verify, key file, property
scripts/test/repair-gate.test.ts   the gate cases
```

## Choices

- **One module, imported by both.** The gate already imports the built `checkFit` from `packages/mcp/dist`. It imports `dist/signing.js` the same way, so there is no copy to keep in step. If the build is missing, the gate blocks and says to run `npm run build`.
- **Signed payload.** `{ input, verdict, checks }`, where `input` is `data.input`, `verdict` is `data.verdict.verdict` and `checks` is `data.verdict.checks`. A saved record is the verdict object with `input` added, so the same three fields sit at its top level and the gate rebuilds the payload from them. The record also keeps `signature`.
- **Canonical JSON.** Recursive key sort, `JSON.stringify` for scalars, no whitespace, `undefined` properties left out so a record read back from disk signs the same as the live object.
- **Signature.** `{ alg: "HMAC-SHA256", keyId, value }`, value in hex. Verification recomputes the HMAC and compares the two strings as buffers with `crypto.timingSafeEqual` (lengths are compared first, because it throws on unequal lengths).
- **Key.** `SECOND_WIND_KEY_FILE`, else `~/.second-wind/verdict.key`. Signing creates it if missing: directory 0700, file written with flag `wx` and mode 0600, so an existing key is never overwritten and a race falls back to reading the winner's file. Verification only reads. An empty key file is an error.
- **Where signing happens.** In the registered tool handler, not in `checkFit`. The gate calls `checkFit` to re-run the rules and must not create a key or sign anything. Only a result with `status: "checked"` is signed.
- **Gate order.** Not fits, then signature, then the checks and technician flag, then the re-run. The re-run now also blocks if the rules ask for a technician, because `requiresTechnician` is not in the signed payload and the re-run is the authority for it.
- **One key id per machine.** Only the local key is known. Any other key id is "unknown".

## Agents

The agent files use `permissions.rules` with a `capability`, an `effect: "allow"` and, in `builder.json`, an `exclude` list. Nothing in the repository shows an `effect: "deny"` rule, so I did not invent one. The two agents get `exclude: ["~/.second-wind/**", "**/.second-wind/**"]` on their `fs_read` rule. That is the supported way to take a path out of an allow rule. I could not test inside Kiro that a path outside the workspace is matched by an `exclude` glob. The agents have no shell capability, which closes the other route to the file. The stronger control is the key's file mode and the fact that it is outside the repository.

## What it does not stop

- Anyone who can read the key file can sign.
- The key is per machine. A record signed on one machine fails on another until `check_fit` is run there.
- The signature covers the input, the verdict and the checks. It does not cover `variant` or `requiresTechnician`. The gate's re-run covers the second.
