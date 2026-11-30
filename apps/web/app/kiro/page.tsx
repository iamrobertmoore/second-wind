import type { Metadata } from "next";
import Link from "next/link";
import { WarningSign } from "../../components/Marks";
import { JUDGE_STEPS } from "../../lib/judge-path";
import { cases } from "../../lib/data";

export const metadata: Metadata = { title: "Use it in Kiro" };

export default function KiroPage() {
  return (
    <>
      <h1>Use it in Kiro</h1>
      <p className="explainer">Follow these steps to see Second Wind work on the Pioneer PL-225 case.</p>
      <ol className="booklet kiro-steps">
        {JUDGE_STEPS.map((s, i) => (
          <li key={s.title} className="step">
            {i > 0 ? (
              <div className="step-ghost" aria-hidden="true">
                Step {i}: {JUDGE_STEPS[i - 1]?.title}
              </div>
            ) : null}
            <div className="step-card">
              <span className="numeral numeral-md" aria-hidden="true">
                {i + 1}
              </span>
              <div className="step-body">
                <h2 className="step-title">
                  <span className="sr-only">Step {i + 1}: </span>
                  {s.title}
                </h2>
                <p>{s.body}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <p className="warning kiro-safety">
        <WarningSign />
        <span>
          Second Wind never guides you to open a sealed power supply or to work on mains wiring. If a repair needs that,
          it says: This repair needs a qualified technician.
        </span>
      </p>
      <p>
        {cases.map((c) => (
          <span key={c.case}>
            <Link href={`/repairs/${c.case}`}>
              See the {c.device.make} {c.device.model} evidence card
            </Link>
            ,{" "}
          </span>
        ))}
        or <Link href="/check">check a part yourself</Link>.
      </p>
    </>
  );
}
