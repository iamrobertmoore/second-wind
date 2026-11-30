import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CitationLine, VerdictPanel } from "../../../components/Evidence";
import { Photo } from "../../../components/Photo";
import { buildCaseView, longDate } from "../../../lib/case-view";
import { CASE_PHOTOS, CASE_TARGETS, cases, findCase, findDevice } from "../../../lib/data";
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

  return (
    <>
      <h1>
        {c.device.make} {c.device.model}: the evidence
      </h1>
      <p className="status">
        {view.outcome ? `Outcome: ${view.outcome}` : "Repair in progress. Outcome pending."}
      </p>

      <section aria-labelledby="plate-title">
        <h2 id="plate-title">The rating plate</h2>
        {photos ? <Photo photo={photos.plate} caption="The rating plate on the back" /> : null}
        <dl>
          {Object.entries(c.plate.printed).map(([key, value]) => (
            <div key={key}>
              <dt>{label(key)}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {c.plate.read_on ? <p className="muted">Plate read on {c.plate.read_on}.</p> : null}
      </section>

      <section aria-labelledby="seen-title">
        <h2 id="seen-title">What was seen</h2>
        <p data-motor={view.motor}>
          Motor: <strong>{view.motor === "running" ? "Running" : "Not yet tested"}</strong>
        </p>
        <dl data-observed>
          {view.observations.map((o) => (
            <div key={o.key} data-observed-key={o.key}>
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
      </section>

      <section aria-labelledby="variant-title">
        <h2 id="variant-title">Your exact variant</h2>
        {variant.variant ? (
          <>
            <p className="big">
              Type {variant.variant.typeCode}{" "}
              <span className="muted">({variant.variant.markets.join(", ")})</span>
            </p>
            <p>
              {variant.status === "confirmed" ? "Printed on the plate." : "Inferred from the plate."}
              {printed ? "" : " The plate does not print the type letters."}
            </p>
            <p>Where the manual lists this type:</p>
            <p>
              <CitationLine c={variant.variant.citation} />
            </p>
          </>
        ) : (
          <p className="status">
            The variant is unknown. Photograph the rating plate on the back of the device. No part can
            be ordered until it is known.
          </p>
        )}
        {variant.steps.length > 0 ? (
          <>
            <h3>How the type was worked out</h3>
            <p>
              Start with every type in the manual&apos;s table. Remove each one the plate rules out.
            </p>
            <ol>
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
                    <p className="muted">
                      This step relies on the approval mark, which is outside the manual.
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          </>
        ) : null}
        {!view.variantAgreesWithCase ? (
          <p className="warning">The rules engine and the case file disagree about the type.</p>
        ) : null}
      </section>

      <section aria-labelledby="parts-title">
        <h2 id="parts-title">
          Candidate {view.partDescription.toLowerCase()}s (manual part {view.partNumber})
        </h2>
        <p className="muted">A listing&apos;s claim is the seller&apos;s statement, not a measurement.</p>
        {view.candidates.map((cand) => (
          <article className="card" key={cand.id} aria-labelledby={`cand-${cand.id}`}>
            <h3 id={`cand-${cand.id}`}>{cand.listing}</h3>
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
      </section>

      <section aria-labelledby="fitting-title" data-fitting>
        <h2 id="fitting-title">Fitting the {view.partDescription.toLowerCase()}</h2>
        {view.fitting.length > 0 ? (
          view.fitting.map((f) => (
            <div key={f.name}>
              <p>
                The manual&apos;s steps for {f.name}. Keep the device unplugged for all of them.
              </p>
              <ol data-fitting-steps>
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
      </section>

      <section aria-labelledby="steps-title">
        <h2 id="steps-title">The repair steps</h2>
        {repair && repair.steps.length > 0 ? (
          <>
            <p>
              {done} of {repair.steps.length} steps done. From the spec <code>{repair.spec}</code>.
            </p>
            <ul className="steps">
              {repair.steps.map((s, i) => (
                <li key={i}>
                  <span aria-hidden="true">{s.done ? "[x] " : "[ ] "}</span>
                  <span className="sr-only">{s.done ? "Done: " : "Not done: "}</span>
                  {s.text}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>The repair spec has not been written yet, so there are no steps to show.</p>
        )}
      </section>

      <section aria-labelledby="outcome-title">
        <h2 id="outcome-title">The outcome</h2>
        <p>{view.outcome ?? "Outcome pending. This page shows a result only when the case file records one."}</p>
        {view.plannedCheck ? (
          <p data-planned-check>
            Planned check: <strong>{view.plannedCheck}</strong>.
          </p>
        ) : null}
      </section>
    </>
  );
}
