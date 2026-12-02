import Link from "next/link";
import { Figures } from "../components/Figures";
import { Inventory } from "../components/Inventory";
import { LiveCheck } from "../components/LiveCheck";
import { ArrowRight, LookSign } from "../components/Marks";
import { Photo } from "../components/Photo";
import { PlatterDrawing } from "../components/PlatterDrawing";
import { StepPanels } from "../components/StepPanels";
import { Rich } from "../components/Rich";
import { CASE_PHOTOS, UNSUPPORTED_SINCE, cases } from "../lib/data";
import { heroCase, newPartView, ownerContext } from "../lib/home-case";
import { JUDGE_STEPS } from "../lib/judge-path";
import { findRepairSteps } from "../lib/spec-steps";

export default function Home() {
  const hero = heroCase();
  const c = hero?.case;
  const photo = c ? CASE_PHOTOS[c.case]?.hero : undefined;
  const year = c ? UNSUPPORTED_SINCE[c.case] : undefined;
  // The claim is shown only when the case file records an outcome and a sourced year exists.
  const revived = hero?.view.outcome !== undefined && year !== undefined;
  const repair = c ? findRepairSteps(c.device.make, c.device.model) : undefined;
  const newPart = hero ? newPartView(hero.view) : undefined;
  const typeCode = hero?.view.variant.variant?.typeCode;

  return (
    <>
      <section className="first" aria-labelledby="home-title">
        <div className="first-lead">
          <div className="lead-head">
            <span className="numeral" aria-hidden="true">
              1
            </span>
            <h1 id="home-title">Will this part fit your exact model?</h1>
          </div>
          <p className="explainer">
            Photograph the rating plate. Second Wind checks by rules whether a part fits, and shows the page that
            proves it.
          </p>
          <figure className="drawing">
            <PlatterDrawing />
          </figure>
        </div>

        {hero ? (
          <>
            <div className="first-inv">
              <Inventory view={hero.view} headingId="inventory-title" />
            </div>
            <section className="first-check callout" aria-labelledby="live-title" data-live-check>
              <h2 id="live-title">
                Check a belt for the <span className="nowrap">{hero.view.device.make} {hero.view.device.model}</span>
              </h2>
              <p className="lede-sm">
                Pick a listing, or type what yours claims.
              </p>
              <LiveCheck input={hero.live} {...(typeCode ? { typeCode } : {})} />
            </section>
          </>
        ) : null}
      </section>

      <section className="chapter" aria-labelledby="steps-title">
        <div className="chapter-head">
          <h2 id="steps-title">The repair, step by step</h2>
        </div>
        {repair && repair.steps.length > 0 ? (
          <>
            <p className="chapter-intro">
              Written as a Kiro spec you can follow. Keep the turntable unplugged until the plug-in step says
              otherwise.
            </p>
            <StepPanels
              steps={repair.steps}
              {...(newPart ? { part: newPart } : {})}
              {...(hero ? { owner: ownerContext(hero.view) } : {})}
            />
          </>
        ) : (
          <p>The repair spec has not been written yet, so there are no steps to show.</p>
        )}
      </section>

      {hero ? (
        <section className="chapter" aria-labelledby="proof-title">
          <div className="chapter-head">
            <h2 id="proof-title">How you will know it works</h2>
          </div>
          <div className="split">
            <div className="callout">
              {hero.view.plannedCheck ? (
                <p className="step-check" data-planned-check>
                  <LookSign size={20} />
                  <span>
                    <strong>Planned check:</strong> {hero.view.plannedCheck}.
                  </span>
                </p>
              ) : null}
              <p>
                A strobe disc is a printed card of rings. Under mains lighting, the ring for the right speed seems to
                stand still. If it drifts, the speed is wrong.
              </p>
              {revived ? (
                <p className="status">Unsupported since {year}. Working again today.</p>
              ) : hero.view.outcome ? (
                <p className="status">{hero.view.outcome}</p>
              ) : (
                <p className="status">Repair in progress. The turntable is not working again yet.</p>
              )}
            </div>
            {photo ? <Photo photo={photo} caption="A 1980s belt-drive turntable" /> : null}
          </div>
        </section>
      ) : null}

      <Figures />

      <section className="chapter" aria-labelledby="kiro-title">
        <div className="chapter-head">
          <h2 id="kiro-title">Use it in Kiro</h2>
        </div>
        <div className="split">
          <ol className="mini-steps">
            {JUDGE_STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="numeral" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3>{s.title}</h3>
                  <p>
                    <Rich text={s.body} />
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="callout">
            <h3 id="more-title">Go further</h3>
            <ul className="link-list">
              <li>
                <Link href="/kiro">The full Kiro guide</Link>
              </li>
              <li>
                <Link href="/check">Check a part for any model in the registry</Link>
              </li>
              {cases.map((rc) => (
                <li key={rc.case}>
                  <Link href={`/repairs/${rc.case}`}>
                    {rc.device.make} {rc.device.model}: the evidence
                  </Link>
                </li>
              ))}
            </ul>
            <p>
              <Link className="btn" href="/kiro">
                Start in Kiro <ArrowRight />
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
