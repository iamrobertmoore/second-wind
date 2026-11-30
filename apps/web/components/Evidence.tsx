import type { Check, Citation, Result, RuleName, Verdict } from "@second-wind/rules";
import { VerdictMark, WarningSign } from "./Marks";

/** The word beside each mark. The manual's own drawings mark a wrong fit INCORRECT. */
export const RESULT_WORD: Record<Result, string> = {
  fits: "FITS",
  does_not_fit: "INCORRECT",
  unknown: "UNKNOWN",
  skipped: "SKIPPED",
};

/** What a screen reader hears, in plain words. */
const RESULT_SPOKEN: Record<Result, string> = {
  fits: "fits",
  does_not_fit: "does not fit",
  unknown: "unknown",
  skipped: "skipped",
};

const RULE_LABEL: Record<RuleName, string> = {
  voltage: "Voltage",
  identity: "Part identity",
  connector: "Connector",
  dimension: "Dimensions",
  supply_source: "Power source",
};

/** The only way a result is drawn: one mark and one word, never colour alone. */
export function Badge({ result, large = false }: { result: Result; large?: boolean }) {
  return (
    <span className={large ? "badge badge-lg" : "badge"} data-badge={result}>
      <VerdictMark result={result} size={large ? 28 : 22} />
      <span aria-hidden="true">{RESULT_WORD[result]}</span>
      <span className="sr-only">{RESULT_SPOKEN[result]}</span>
    </span>
  );
}

export function CitationLine({ c }: { c: Citation }) {
  return (
    <span className="citation">
      <a href={c.url}>
        {c.manual}, page {c.page}
      </a>
      {c.quote ? <q>{c.quote}</q> : null}
    </span>
  );
}

export function CheckList({ checks }: { checks: Check[] }) {
  return (
    <ol className="checks">
      {checks.map((check) => (
        <li key={check.rule} data-rule={check.rule} data-result={check.result}>
          <h4>
            {RULE_LABEL[check.rule]} <Badge result={check.result} />
          </h4>
          <p>{check.summary}</p>
          {check.citations.length === 0 ? (
            <p className="muted">No manual page applies to this check.</p>
          ) : (
            <ul>
              {check.citations.map((c, i) => (
                <li key={i}>
                  <CitationLine c={c} />
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}

/** The verdict, what is missing when it is unknown, and the safety line. */
export function VerdictPanel({ verdict, canOrder }: { verdict: Verdict; canOrder: boolean }) {
  const missing = verdict.checks.filter((c) => c.result === "unknown");
  const variantUnknown = verdict.variant.status === "unknown";
  return (
    <div className="verdict" data-verdict={verdict.verdict}>
      <p className="verdict-line">
        Verdict: <Badge result={verdict.verdict} large />
      </p>
      {verdict.verdict === "unknown" && (missing.length > 0 || variantUnknown) ? (
        <div className="missing">
          <p>This is not a yes. Evidence is missing:</p>
          <ul>
            {variantUnknown && !missing.some((c) => c.rule === "voltage") ? (
              <li>The variant is not known yet. Photograph the rating plate on the back of the device.</li>
            ) : null}
            {missing.map((c) => (
              <li key={c.rule}>{c.summary}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {verdict.requiresTechnician ? (
        <p className="warning">
          <WarningSign />
          <span>The manual marks this part as safety-critical. This repair needs a qualified technician.</span>
        </p>
      ) : null}
      {canOrder ? <p>This part is proven to fit by the rules below.</p> : null}
      <p className="muted">A listing&apos;s claim is the seller&apos;s statement, not a measurement.</p>
      <CheckList checks={verdict.checks} />
    </div>
  );
}
