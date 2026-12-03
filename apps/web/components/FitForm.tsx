"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { decide, resolveVariant } from "@second-wind/rules";
import type { Candidate, MeasuredDimension, PlateEvidence, Range, Verdict, VariantResolution } from "@second-wind/rules";
import type { Device } from "@second-wind/registry";
import { toRulesDevice } from "../lib/adapter";
import { VerdictPanel } from "./Evidence";
import { ResultBox } from "./ResultBox";
import type { CheckedPart } from "./ResultBox";

const NOT_SURE = "__not_sure__";
const FROM_PLATE = "__from_plate__";

/** Approval marks the site can ask about, each tied to the one market it belongs to. */
const MARKS = [{ mark: "BEAB", market: "United Kingdom", label: "BEAB Approved (United Kingdom)" }] as const;

/** Every range written like "220-240" or "110 to 127" in what the owner typed from the plate. */
export function plateRanges(text: string): Range[] {
  const out: Range[] = [];
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)/gi)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    out.push({ min: Math.min(a, b), max: Math.max(a, b) });
  }
  return out;
}

export function plateEvidence(volts: string, marks: string[]): PlateEvidence {
  const evidence: PlateEvidence = {};
  const ranges = plateRanges(volts);
  if (ranges.length > 0) evidence.printedSupplyRanges = ranges;
  const chosen = MARKS.filter((m) => marks.includes(m.mark)).map(({ mark, market }) => ({ mark, market }));
  if (chosen.length > 0) evidence.approvalMarks = chosen;
  return evidence;
}

const list = (text: string): string[] =>
  text
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

/** Blank means "not stated". Anything else must be a finite number. */
function num(text: string): number | undefined {
  if (text.trim() === "") return undefined;
  const n = Number(text);
  return Number.isFinite(n) ? n : undefined;
}

/** One dimension per line: a name, then a number, for example "length 195". */
function dimensions(text: string): MeasuredDimension[] {
  const out: MeasuredDimension[] = [];
  for (const line of text.split("\n")) {
    const m = /^\s*(.+?)\s*[:=]?\s*(-?\d+(?:\.\d+)?)\s*(?:mm|cm|in)?\s*$/.exec(line);
    if (m?.[1] !== undefined && m[2] !== undefined) out.push({ name: m[1], value: Number(m[2]) });
  }
  return out;
}

export function FitForm({ devices }: { devices: Device[] }) {
  const makes = useMemo(() => [...new Set(devices.map((d) => d.make))], [devices]);
  const [make, setMake] = useState(makes[0] ?? "");
  const models = devices.filter((d) => d.make === make);
  const [model, setModel] = useState(models[0]?.model ?? "");
  const [type, setType] = useState("");
  const [plateVolts, setPlateVolts] = useState("");
  const [plateMarks, setPlateMarks] = useState<string[]>([]);
  const [partNumber, setPartNumber] = useState("");
  const [claimedParts, setClaimedParts] = useState("");
  const [claimedModels, setClaimedModels] = useState("");
  const [vMin, setVMin] = useState("");
  const [vMax, setVMax] = useState("");
  const [connType, setConnType] = useState("");
  const [connPins, setConnPins] = useState("");
  const [dims, setDims] = useState("");
  const [result, setResult] = useState<{ verdict: Verdict; partChecked: string; part: CheckedPart } | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const registryDevice = devices.find((d) => d.make === make && d.model === model);
  const view = useMemo(() => (registryDevice ? toRulesDevice(registryDevice) : undefined), [registryDevice]);
  const fromPlate: VariantResolution | undefined = useMemo(
    () => (view && type === FROM_PLATE ? resolveVariant(view.device, plateEvidence(plateVolts, plateMarks)) : undefined),
    [view, type, plateVolts, plateMarks],
  );

  function onMake(next: string) {
    setMake(next);
    setModel(devices.find((d) => d.make === next)?.model ?? "");
    setType("");
    setPartNumber("");
    setResult(null);
  }

  function onModel(next: string) {
    setModel(next);
    setType("");
    setPartNumber("");
    setResult(null);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!view) return;
    const variant =
      type === FROM_PLATE && fromPlate
        ? fromPlate
        : type === NOT_SURE || type === ""
          ? resolveVariant(view.device, {})
          : resolveVariant(view.device, { printedTypeCode: type });
    const part = view.parts.find((p) => p.partNumber === partNumber);
    const min = num(vMin);
    const max = num(vMax);
    const pins = num(connPins);
    const claims: Candidate["claims"] = {
      models: list(claimedModels),
      partNumbers: list(claimedParts),
    };
    if (min !== undefined && max !== undefined) claims.ratedVolts = { min, max };
    if (connType.trim() !== "") {
      claims.connector = pins === undefined ? { type: connType.trim() } : { type: connType.trim(), pins };
    }
    const measured = dimensions(dims);
    if (measured.length > 0) claims.dimensions = measured;

    const ctx = { device: view.device, variant, candidate: { claims } };
    setResult({
      verdict: decide(part ? { ...ctx, part } : ctx),
      partChecked: part ? `${part.description} ${part.partNumber}` : "no listed part",
      part: part ? { description: part.description, partNumber: part.partNumber } : undefined,
    });
  }

  const variants = registryDevice?.variants ?? [];
  const parts = view?.parts ?? [];
  const canOrder = result !== null && result.verdict.verdict === "fits" && !result.verdict.requiresTechnician;

  return (
    <form className="fit" onSubmit={onSubmit} data-ready={ready ? "yes" : "no"}>
      <FitGroup n={1} id="group-device" title="The device">
        <div className="callout fit-fields">
        <label>
          Make
          <select value={make} onChange={(e) => onMake(e.target.value)}>
            {makes.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          Model
          <select value={model} onChange={(e) => onModel(e.target.value)}>
            {models.map((d) => (
              <option key={d.model} value={d.model}>{d.model}</option>
            ))}
          </select>
        </label>
        <label>
          Type
          <span className="hint">The type letters are in the manual&apos;s table. If your plate does not print them, choose &quot;Work it out from my plate&quot;.</span>
          <select value={type} onChange={(e) => setType(e.target.value)} required>
            <option value="">Choose a type</option>
            {variants.map((v) => (
              <option key={v.type} value={v.type}>
                {v.type} ({v.destination})
              </option>
            ))}
            {variants.length > 1 ? <option value={FROM_PLATE}>Work it out from my plate</option> : null}
            <option value={NOT_SURE}>I am not sure</option>
          </select>
        </label>
        {type === FROM_PLATE ? (
          <fieldset className="plate-fields" data-plate>
            <legend>What your rating plate prints</legend>
            <label>
              Supply voltage
              <span className="hint">As printed, for example 220-240. If it prints two ranges, give both: 110-127, 220-240.</span>
              <input type="text" value={plateVolts} onChange={(e) => setPlateVolts(e.target.value)} />
            </label>
            {MARKS.filter((m) => variants.some((v) => v.destination === m.market)).map((m) => (
              <label key={m.mark} className="check-row">
                <input
                  type="checkbox"
                  checked={plateMarks.includes(m.mark)}
                  onChange={(e) =>
                    setPlateMarks((prev) => (e.target.checked ? [...prev, m.mark] : prev.filter((x) => x !== m.mark)))
                  }
                />
                The plate carries the {m.label} mark
              </label>
            ))}
            <PlateOutcome resolution={fromPlate} />
          </fieldset>
        ) : null}
        {variants.length === 0 ? (
          <p className="status">
            The registry has no verified types for this model yet. Photograph the rating plate on the back.
          </p>
        ) : null}

        <label>
          Part to replace
          <select value={partNumber} onChange={(e) => setPartNumber(e.target.value)} disabled={parts.length === 0}>
            <option value="">{parts.length === 0 ? "No parts listed" : "Choose a part"}</option>
            {parts.map((p) => (
              <option key={p.partNumber} value={p.partNumber}>
                {p.description} ({p.partNumber}){p.safetyCritical ? ", safety-critical" : ""}
              </option>
            ))}
          </select>
        </label>
        {parts.length === 0 ? (
          <p className="status">
            The registry lists no parts for this model, so only the checks that need no part can run.
          </p>
        ) : null}
        </div>
      </FitGroup>

      <FitGroup n={2} id="group-listing" title="What the listing says">
        <div className="panel fit-fields">
          <label>
            Part numbers it claims
            <span className="hint">Separate with commas. Leave blank if it names none.</span>
            <input type="text" value={claimedParts} onChange={(e) => setClaimedParts(e.target.value)} />
          </label>
          <label>
            Models it claims
            <span className="hint">For example PL-225. Leave blank if it names none.</span>
            <input type="text" value={claimedModels} onChange={(e) => setClaimedModels(e.target.value)} />
          </label>
          <div className="row">
            <div>
              <label>
                Rated from (volts)
                <input type="text" inputMode="decimal" value={vMin} onChange={(e) => setVMin(e.target.value)} />
              </label>
            </div>
            <div>
              <label>
                Rated up to (volts)
                <input type="text" inputMode="decimal" value={vMax} onChange={(e) => setVMax(e.target.value)} />
              </label>
            </div>
          </div>
          <div className="row">
            <div>
              <label>
                Connector type
                <input type="text" value={connType} onChange={(e) => setConnType(e.target.value)} />
              </label>
            </div>
            <div>
              <label>
                Pins
                <input type="text" inputMode="numeric" value={connPins} onChange={(e) => setConnPins(e.target.value)} />
              </label>
            </div>
          </div>
          <label>
            Dimensions
            <span className="hint">One per line: a name, then a number. For example: length 195</span>
            <textarea rows={3} value={dims} onChange={(e) => setDims(e.target.value)} />
          </label>
        </div>
      </FitGroup>

      <FitGroup n={3} id="group-result" title="Check it">
        <button className="btn primary" type="submit">Check the part</button>

        <section className="result-region" aria-labelledby="result-title" aria-live="polite" id="result">
          {result ? (
            <>
              <h3 id="result-title">
                Result for {make} {model}, {result.partChecked}
              </h3>
              <ResultBox verdict={result.verdict} part={result.part} />
              <VerdictPanel verdict={result.verdict} canOrder={canOrder} showVerdict={false} folded />
            </>
          ) : (
            <>
              <h3 id="result-title">Result</h3>
              <ResultBox verdict={null} />
            </>
          )}
        </section>
      </FitGroup>
    </form>
  );
}

/** What the plate evidence leaves, step by step, as the owner types it. */
function PlateOutcome({ resolution }: { resolution: VariantResolution | undefined }) {
  if (!resolution || resolution.steps.length === 0) {
    return <p className="status" data-plate-outcome="none">Type what the plate prints. Each piece of evidence removes the types it rules out.</p>;
  }
  return (
    <div className="plate-outcome" data-plate-outcome={resolution.status} aria-live="polite">
      <ol>
        {resolution.steps.map((s, i) => (
          <li key={i}>
            {s.evidence} {s.removed.length > 0 ? <>Removed: {s.removed.join(", ")}.</> : <>Removes no type.</>}{" "}
            Left: {s.remaining.length > 0 ? s.remaining.join(", ") : "none"}.
          </li>
        ))}
      </ol>
      <p className="plate-verdict">
        {resolution.status === "inferred" && resolution.variant
          ? <>Your plate leaves one type: <strong>{resolution.variant.typeCode}</strong>, inferred.</>
          : <>More than one type is left, or none, so the type stays <strong>unknown</strong>.</>}
      </p>
    </div>
  );
}

/** One numbered group of the form, headed like a chapter of the booklet. */
function FitGroup({ n, id, title, children }: { n: number; id: string; title: string; children: ReactNode }) {
  return (
    <section className="fit-group" aria-labelledby={id}>
      <div className="chapter-head">
        <span className="numeral numeral-md" aria-hidden="true">
          {n}
        </span>
        <h2 id={id}>{title}</h2>
      </div>
      {children}
    </section>
  );
}
