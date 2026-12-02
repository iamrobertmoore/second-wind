import type { Check, Citation, Result, RuleName, Verdict } from "@second-wind/rules";
import { VerdictMark, WarningSign } from "./Marks";
import { skippedLine, withoutSellerNote } from "../lib/owner-text";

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

/**
 * One call-out for a candidate: the verdict mark and word, the check that decided it with its citation,
 * and one line for the checks that were skipped. A check that is not skipped is never folded away.
 * The page's chapter intro carries the seller sentence, so it is taken out of the summary here.
 */
function decidingCheck(verdict: Verdict): Check | undefined {
  const decided = verdict.checks.filter((c) => c.result === verdict.verdict);
  return (
    decided.find((c) => c.rule === "identity") ??
    decided[0] ??
    verdict.checks.find((c) => c.rule === "identity") ??
    verdict.checks[0]
  );
}

export function CandidateCallout({ verdict, canOrder }: { verdict: Verdict; canOrder: boolean }) {
  const deciding = decidingCheck(verdict);
  const rest = verdict.checks.filter((c) => c !== deciding);
  const shown = rest.filter((c) => c.result !== "skipped");
  const skipped = skippedLine(rest);
  return (
    <div className="callout cand-callout" data-verdict={verdict.verdict}>
      <p className="verdict-line">
        <Badge result={verdict.verdict} large />
      </p>
      {deciding ? (
        <div data-rule={deciding.rule} data-result={deciding.result}>
          <h4>{RULE_LABEL[deciding.rule]}</h4>
          <p>{withoutSellerNote(deciding.summary)}</p>
          {deciding.citations.length === 0 ? (
            <p className="muted">No manual page applies to this check.</p>
          ) : (
            deciding.citations.map((c, i) => (
              <p key={i}>
                <CitationLine c={c} />
              </p>
            ))
          )}
        </div>
      ) : null}
      {verdict.verdict === "unknown" ? <p>This is not a yes. Evidence is missing.</p> : null}
      {verdict.requiresTechnician ? (
        <p className="warning">
          <WarningSign />
          <span>The manual marks this part as safety-critical. This repair needs a qualified technician.</span>
        </p>
      ) : null}
      {canOrder ? <p>No rule found a reason it does not fit. Checks the manual has no data for are listed as skipped.</p> : null}
      {shown.length > 0 ? <CheckList checks={shown} /> : null}
      {skipped ? (
        <p className="skipped" data-skipped>
          {skipped}
        </p>
      ) : null}
    </div>
  );
}

/** The verdict, what is missing when it is unknown, and the safety line. */
export function VerdictPanel({
  verdict,
  canOrder,
  showVerdict = true,
  folded = false,
}: {
  verdict: Verdict;
  canOrder: boolean;
  /** False when a call-out above already draws the verdict mark and word. */
  showVerdict?: boolean;
  /** True to show the deciding check, fold the skipped ones into one line and say the seller sentence once. */
  folded?: boolean;
}) {
  const missing = verdict.checks.filter((c) => c.result === "unknown");
  const variantUnknown = verdict.variant.status === "unknown";
  const deciding = decidingCheck(verdict);
  const shown = folded
    ? verdict.checks
        .filter((c) => c === deciding || c.result !== "skipped")
        .map((c) => ({ ...c, summary: withoutSellerNote(c.summary) }))
    : verdict.checks;
  const skipped = folded ? skippedLine(verdict.checks.filter((c) => c !== deciding)) : "";
  return (
    <div className="verdict" data-verdict={verdict.verdict}>
      {showVerdict ? (
        <p className="verdict-line">
          Verdict: <Badge result={verdict.verdict} large />
        </p>
      ) : null}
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
      {canOrder ? <p>No rule below found a reason it does not fit. Checks the manual has no data for are skipped.</p> : null}
      <p className="muted">A listing&apos;s claim is the seller&apos;s statement, not a measurement.</p>
      <CheckList checks={shown} />
      {skipped ? (
        <p className="skipped" data-skipped>
          {skipped}
        </p>
      ) : null}
    </div>
  );
}
