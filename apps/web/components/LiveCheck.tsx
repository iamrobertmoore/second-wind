"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { decide, resolveVariant } from "@second-wind/rules";
import type { Candidate, Verdict } from "@second-wind/rules";
import { toRulesDevice } from "../lib/adapter";
import type { LiveCheckInput } from "../lib/home-case";
import { VerdictPanel } from "./Evidence";
import { WarningSign } from "./Marks";

const TYPED = "__typed__";

const tokens = (text: string): string[] =>
  text
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

type Outcome =
  | { kind: "empty"; message: string }
  | { kind: "error" }
  | { kind: "verdict"; title: string; verdict: Verdict; canOrder: boolean };

/** The home page's check: pick a candidate or type a claim, and the rules decide as you go. */
export function LiveCheck({ input, typeCode }: { input: LiveCheckInput; typeCode?: string }) {
  const id = useId();
  const [choice, setChoice] = useState("");
  const [typed, setTyped] = useState("");
  const [plate, setPlate] = useState<"read" | "unread">("read");
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const rules = useMemo(() => {
    try {
      return toRulesDevice(input.device);
    } catch {
      return undefined;
    }
  }, [input.device]);

  const outcome: Outcome = useMemo(() => {
    if (choice === "") return { kind: "empty", message: "Choose a belt above, or type what a listing claims." };
    let candidate: Candidate | undefined;
    let title: string;
    if (choice === TYPED) {
      const claims = tokens(typed);
      if (claims.length === 0) {
        return { kind: "empty", message: "Type the model or part number the listing names, for example PL-225." };
      }
      candidate = { claims: { models: claims, partNumbers: claims } };
      title = `a part that claims ${claims.join(", ")}`;
    } else {
      const found = input.candidates.find((c) => c.id === choice);
      candidate = found?.candidate;
      title = found?.name ?? choice;
    }
    try {
      if (rules === undefined || candidate === undefined) throw new Error("missing data");
      const part = rules.parts.find((p) => p.partNumber === input.partNumber);
      if (part === undefined) throw new Error("missing part");
      const variant = resolveVariant(rules.device, plate === "read" ? input.plate : {});
      const verdict = decide({ device: rules.device, variant, part, candidate });
      return {
        kind: "verdict",
        title,
        verdict,
        canOrder: verdict.verdict === "fits" && !verdict.requiresTechnician,
      };
    } catch {
      return { kind: "error" };
    }
  }, [choice, typed, plate, rules, input]);

  return (
    <form className="live" data-ready={ready ? "yes" : "no"} onSubmit={(e) => e.preventDefault()}>
      <fieldset className="choices">
        <legend>Which belt?</legend>
        {input.candidates.map((c) => (
          <label className="choice" key={c.id}>
            <input
              type="radio"
              name={`${id}-part`}
              value={c.id}
              checked={choice === c.id}
              onChange={() => setChoice(c.id)}
            />
            <span>
              {c.name}
              <small>
                <span className="claim-long">{c.claimLine}</span>
                <span className="claim-short">{c.shortClaim}</span>
              </small>
            </span>
          </label>
        ))}
        <label className="choice">
          <input
            type="radio"
            name={`${id}-part`}
            value={TYPED}
            checked={choice === TYPED}
            onChange={() => setChoice(TYPED)}
          />
          <span>
            Type what your listing claims
            <small>A model or a part number. Separate several with commas.</small>
          </span>
        </label>
        {choice === TYPED ? (
          <>
            <label className="field-label" htmlFor={`${id}-typed`}>
              Model or part number it claims
            </label>
            <input
              id={`${id}-typed`}
              type="text"
              value={typed}
              autoComplete="off"
              placeholder="For example PL-225 or PEB1060"
              onChange={(e) => setTyped(e.target.value)}
            />
          </>
        ) : null}
      </fieldset>

      <fieldset className="choices">
        <legend>Your rating plate</legend>
        <label className="choice">
          <input type="radio" name={`${id}-plate`} checked={plate === "read"} onChange={() => setPlate("read")} />
          <span>
            Use the plate of this turntable
            <small>{typeCode ? `Type ${typeCode}, inferred from the plate` : "As read for this repair"}</small>
          </span>
        </label>
        <label className="choice">
          <input type="radio" name={`${id}-plate`} checked={plate === "unread"} onChange={() => setPlate("unread")} />
          <span>
            My plate has not been read yet
            <small>The rules then cannot know your exact model</small>
          </span>
        </label>
      </fieldset>

      <div className="result" aria-live="polite" data-live-result={outcome.kind}>
        {outcome.kind === "empty" ? <p className="state">{outcome.message}</p> : null}
        {outcome.kind === "error" ? (
          <p className="state state-error" role="alert">
            <WarningSign />
            <span>
              The check could not run, so there is no verdict. Reload the page, or use the full check on the Check a
              part page.
            </span>
          </p>
        ) : null}
        {outcome.kind === "verdict" ? (
          <>
            <h3>Result for {outcome.title}</h3>
            <VerdictPanel verdict={outcome.verdict} canOrder={outcome.canOrder} />
          </>
        ) : null}
      </div>
      <noscript>
        <p className="state">The live check needs JavaScript. The evidence card shows every verdict with its page.</p>
      </noscript>
    </form>
  );
}
