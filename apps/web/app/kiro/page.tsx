import type { Metadata } from "next";
import { JUDGE_STEPS } from "../../lib/judge-path";

export const metadata: Metadata = { title: "Use it in Kiro" };

export default function KiroPage() {
  return (
    <>
      <h1>Use it in Kiro</h1>
      <p>Follow these steps to see Second Wind work on the Pioneer PL-225 case.</p>
      <ol>
        {JUDGE_STEPS.map((s) => (
          <li key={s.title}>
            <h2>{s.title}</h2>
            <p>{s.body}</p>
          </li>
        ))}
      </ol>
      <p className="muted">
        Second Wind never guides you to open a sealed power supply or to work on mains wiring. If a
        repair needs that, it says: This repair needs a qualified technician.
      </p>
    </>
  );
}
