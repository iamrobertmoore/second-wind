import type { Check, Citation, Outcome, Result, RuleName, Verdict } from "@second-wind/rules";

export const VERDICT_LABEL: Record<Outcome, string> = {
  fits: "Fits",
  does_not_fit: "Does not fit",
  unknown: "Unknown",
};

const RESULT_LABEL: Record<Result, string> = {
  fits: "Fits",
  does_not_fit: "Does not fit",
  unknown: "Unknown",
  skipped: "Skipped",
};

const RULE_LABEL: Record<RuleName, string> = {
  voltage: "Voltage",
  identity: "Part identity",
  connector: "Connector",
  dimension: "Dimensions",
  supply_source: "Power source",
};

/** Words, not colour alone. */
export function Badge({ result }: { result: Result }) {
  return <span className={`badge badge-${result}`}>{RESULT_LABEL[result]}</span>;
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
  return (
    <div className="verdict" data-verdict={verdict.verdict}>
      <p className="verdict-line">
        Verdict: <Badge result={verdict.verdict} />
      </p>
      {verdict.verdict === "unknown" && missing.length > 0 ? (
        <div className="missing">
          <p>This is not a yes. Evidence is missing:</p>
          <ul>
            {missing.map((c) => (
              <li key={c.rule}>{c.summary}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {verdict.requiresTechnician ? (
        <p className="warning">
          The manual marks this part as safety-critical. This repair needs a qualified technician.
        </p>
      ) : null}
      {canOrder ? <p>This part is proven to fit by the rules above.</p> : null}
      <p className="muted">A listing&apos;s claim is the seller&apos;s statement, not a measurement.</p>
      <CheckList checks={verdict.checks} />
    </div>
  );
}
