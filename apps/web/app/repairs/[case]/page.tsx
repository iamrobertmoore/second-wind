import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CitationLine, VerdictPanel } from "../../../components/Evidence";
import { Inventory } from "../../../components/Inventory";
import { WarningSign } from "../../../components/Marks";
import { Photo } from "../../../components/Photo";
import { StepPanels } from "../../../components/StepPanels";
import { buildCaseView, longDate } from "../../../lib/case-view";
import { CASE_PHOTOS, CASE_TARGETS, cases, findCase, findDevice } from "../../../lib/data";
import { candidateName, newPartView, ownerContext } from "../../../lib/home-case";
import { findRepairSteps } from "../../../lib/spec-steps";

type Params = { case: string };

export function generateStaticParams(): Params[] {
  return cases.map((c) => ({ case: c.case }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const c = findCase((await params).case);
  return { title: c ? `${c.device.make} ${c.device.model}: the evidence` : "Repair" };
}

const label = (key: string): string => key.replace(/_/g, " ");

const ORDER_LABEL: Record<string, string> = { ordered: "Ordered", delivered: "Delivered", fitted: "Fitted" };

function Chapter({ n, id, title, children, ...rest }: { n: number; id: string; title: ReactNode; children: ReactNode } & Record<`data-${string}`, boolean | string>) {
  return (
    <section className="chapter" aria-labelledby={id} {...rest}>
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

export default async function RepairPage({ params }: { params: Promise<Params> }) {
  const c = findCase((await params).case);
  if (!c) notFound();
  const device = findDevice(c.device.make, c.device.model);
  const target = CASE_TARGETS[c.case];
  if (!device || !target) notFound();

  const view = buildCaseView(c, device, target);
  const photos = CASE_PHOTOS[c.case];
  const repair = findRepairSteps(c.device.make, c.device.model);
  const done = repair ? repair.steps.filter((s) => s.done).length : 0;
  const variant = view.variant;
  const printed = c.plate.type_code_printed;
  const part = view.partDescription.toLowerCase();
  const newPart = newPartView(view);

  return (
    <>
      <div className="first card-top">
        <div className="first-lead">
          <h1>
            {c.device.make} {c.device.model}: the evidence
          </h1>
          <p className="status">
            {view.outcome ? `Outcome: ${view.outcome}` : "Repair in progress. Outcome pending."}
          </p>
          <p className="explainer">
            Every fact below names the manual and page it comes from. The rules engine decided each verdict.
          </p>
        </div>
        <div className="first-inv">
          <Inventory view={view} headingId="inventory-title" showLink={false} />
        </div>
      </div>

      <Chapter n={1} id="plate-title" title="The rating plate">
        <div className="split">
          <div className="callout">
            <table>
              <caption className="sr-only">What the rating plate prints</caption>
              <tbody>
                {Object.entries(c.plate.printed).map(([key, value]) => (
                  <tr key={key}>
                    <th scope="row">{label(key)}</th>
                    <td>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {c.plate.read_on ? <p className="source">Plate read on {longDate(c.plate.read_on)}.</p> : null}
          </div>
          {photos ? <Photo photo={photos.plate} caption="The rating plate on the back" /> : null}
        </div>
      </Chapter>

      <Chapter n={2} id="seen-title" title="What was seen">
        <div className="callout">
          <p data-motor={view.motor}>
            Motor: <strong>{view.motor === "running" ? "Running" : "Not yet tested"}</strong>
          </p>
          <dl className="facts" data-observed>
            {view.observations.map((o) => (
              <div key={o.key} data-observed-key={o.key} style={{ display: "contents" }}>
                <dt>{label(o.key)}</dt>
                <dd>
                  {o.citation ? (
                    <>
                      <a href={o.citation.url}>{o.text}</a>
                      <q>{o.citation.quote}</q>
                    </>
                  ) : (
                    o.text
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Chapter>

      <Chapter n={3} id="variant-title" title="Your exact variant">
        <div className="split">
          <div className="callout">
            {variant.variant ? (
              <>
                <p className="type-code">
                  Type {variant.variant.typeCode} <span className="muted">({variant.variant.markets.join(", ")})</span>
                </p>
                <p>
                  {variant.status === "confirmed"
                    ? "Printed on the plate."
                    : `The variant worked out from your plate (type ${variant.variant.typeCode}).`}
                  {printed ? "" : " The plate does not print the type letters."}
                </p>
                <p>Where the manual lists this type:</p>
                <p>
                  <CitationLine c={variant.variant.citation} />
                </p>
              </>
            ) : (
              <p className="status">
                The variant is unknown. Photograph the rating plate on the back of the device. No part can be ordered
                until it is known.
              </p>
            )}
            {!view.variantAgreesWithCase ? (
              <p className="warning">
                <WarningSign />
                <span>The rules engine and the case file disagree about the type.</span>
              </p>
            ) : null}
          </div>
          {variant.steps.length > 0 ? (
            <div className="panel">
              <h3>How the type was worked out</h3>
              <p>Start with every type in the manual&apos;s table. Remove each one the plate rules out.</p>
              <ol className="elim">
                {variant.steps.map((s, i) => (
                  <li key={i}>
                    <p>
                      {s.evidence} Removed: {s.removed.length > 0 ? s.removed.join(", ") : "none"}. Left:{" "}
                      {s.remaining.join(", ")}.
                    </p>
                    <p>
                      <CitationLine c={s.citation} />
                    </p>
                    {s.kind === "approval_mark" ? (
                      <p className="muted">This step relies on the approval mark, which is outside the manual.</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      </Chapter>

      <Chapter
        n={4}
        id="parts-title"
        title={
          <>
            Candidate {part}s (manual part {view.partNumber})
          </>
        }
      >
        <p className="chapter-intro">A listing&apos;s claim is the seller&apos;s statement, not a measurement.</p>
        <div className="cand-grid">
          {view.candidates.map((cand) => (
            <article className="callout" key={cand.id} aria-labelledby={`cand-${cand.id}`}>
              <div className="cand-head">
                <h3 id={`cand-${cand.id}`}>
                  {candidateName(cand, view.partDescription)}: {cand.listing}
                </h3>
              </div>
              <p>
                Claims model: {cand.claims.models.length > 0 ? cand.claims.models.join(", ") : "none"}. Claims part
                number: {cand.claims.partNumbers.length > 0 ? cand.claims.partNumbers.join(", ") : "none"}.
                {cand.priceGbp !== undefined ? ` Price £${cand.priceGbp.toFixed(2)}.` : ""}
              </p>
              {cand.order ? (
                <p className="order" data-order={cand.order.status}>
                  <strong>{ORDER_LABEL[cand.order.status] ?? cand.order.status}</strong> on {longDate(cand.order.on)}.
                  {cand.order.expected
                    ? ` Expected ${longDate(cand.order.expected.from)} to ${longDate(cand.order.expected.to)}.`
                    : ""}
                </p>
              ) : null}
              <VerdictPanel verdict={cand.verdict} canOrder={cand.canOrder} />
            </article>
          ))}
        </div>
      </Chapter>

      <Chapter n={5} id="fitting-title" title={`Fitting the ${part}`} data-fitting>
        {view.fitting.length > 0 ? (
          view.fitting.map((f) => (
            <div key={f.name} className="callout">
              <p>The manual&apos;s steps for {f.name}. Keep the device unplugged for all of them.</p>
              <ol className="check-steps" data-fitting-steps>
                {f.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              <p>
                <CitationLine c={{ manual: f.citation.manual, page: String(f.citation.page), url: f.citation.url }} />
              </p>
            </div>
          ))
        ) : (
          <p>The registry holds no fitting steps for this part. Find them in the manual before you go on.</p>
        )}
      </Chapter>

      <Chapter n={6} id="steps-title" title="The repair steps">
        {repair && repair.steps.length > 0 ? (
          <>
            <p className="chapter-intro">
              {done} of {repair.steps.length} steps done. Written as a Kiro spec you can follow.
            </p>
            <StepPanels
              steps={repair.steps}
              {...(newPart ? { part: newPart } : {})}
              owner={ownerContext(view)}
              idPrefix="card"
            />
          </>
        ) : (
          <p>The repair spec has not been written yet, so there are no steps to show.</p>
        )}
      </Chapter>

      <Chapter n={7} id="outcome-title" title="The outcome">
        <div className="callout">
          <p>{view.outcome ?? "Outcome pending. This page shows a result only when the case file records one."}</p>
          {view.plannedCheck ? (
            <p data-planned-check>
              Planned check: <strong>{view.plannedCheck}</strong>.
            </p>
          ) : null}
        </div>
      </Chapter>
    </>
  );
}
