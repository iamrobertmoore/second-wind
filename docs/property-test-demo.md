# The property tests catching a broken voltage rule

Kiro wrote the rules engine's correctness properties into the `rules-engine` spec, then as fast-check tests in `packages/rules/test/rules.property.test.ts`. To check they earn their place, I broke the voltage rule on purpose on 2 December 2026 and ran them.

## The break

In `packages/rules/src/rules/voltage.ts`, the containment check was replaced with one that only looks at one end of the range:

```diff
-  const fits = contains(rated, supply);
+  const fits = rated.min <= supply.max; // deliberately broken: checks only one end of the range
```

## The run

```bash
cd packages/rules && npx vitest run test/rules.property.test.ts
```

```
 ❯ test/rules.property.test.ts (10 tests | 2 failed)
   ❯ voltage rule, properties (2)
     × voltage containment: fits if and only if the part range contains the device range
     × wrong voltage is always caught: a UK 220 to 240 V unit never accepts a part rated only within 100 to 130 V

 FAIL  voltage containment: fits if and only if the part range contains the device range
Error: Property failed after 1 tests
Counterexample: [{"min":0,"max":1},{"min":1,"max":1}]
Shrunk 22 time(s)

 FAIL  wrong voltage is always caught: a UK 220 to 240 V unit never accepts a part rated only within 100 to 130 V
Error: Property failed after 1 tests
Counterexample: [{"min":100,"max":100},false]
Shrunk 3 time(s)

      Tests  2 failed | 8 passed (10)
```

The second counterexample is the one that matters for a real owner. A part rated at 100 V, offered for a UK deck that runs on 220 to 240 V, was accepted by the broken rule. fast-check shrank its way to the smallest such part, 100 V exactly. The first counterexample is the same fault in the abstract: a device running on 0 to 1 V and a part rated at 1 V only.

The rule was put back straight after the run. All 10 properties pass on `main`.
