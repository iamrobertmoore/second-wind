import Link from "next/link";
import { Figures } from "../components/Figures";
import { Photo } from "../components/Photo";
import { CASE_PHOTOS, UNSUPPORTED_SINCE, cases } from "../lib/data";

export default function Home() {
  const hero = cases[0];
  const photo = hero ? CASE_PHOTOS[hero.case]?.hero : undefined;
  const year = hero ? UNSUPPORTED_SINCE[hero.case] : undefined;
  // The claim is shown only when the case file records an outcome and a sourced year exists.
  const outcome = hero ? (hero as unknown as { outcome?: unknown }).outcome : undefined;
  const revived = typeof outcome === "string" && year !== undefined;

  return (
    <>
      <h1>Second Wind</h1>
      <p className="lede">
        Second Wind reads the rating plate on your old device, checks by rules whether a replacement
        part fits your exact unit, and shows the evidence.
      </p>

      {photo ? (
        <section aria-labelledby="hero-title">
          <h2 id="hero-title">The first revival</h2>
          <Photo photo={photo} caption="A 1980s belt-drive turntable" />
          {revived ? (
            <p className="hero-line">Unsupported since {year}. Working again today.</p>
          ) : (
            <p className="status">Repair in progress. The turntable is not working again yet.</p>
          )}
        </section>
      ) : null}

      <section aria-labelledby="repairs-title">
        <h2 id="repairs-title">Repairs</h2>
        <ul>
          {cases.map((c) => (
            <li key={c.case}>
              <Link href={`/repairs/${c.case}`}>
                {c.device.make} {c.device.model}: the evidence
              </Link>
            </li>
          ))}
        </ul>
        <p>
          <Link href="/check">Check a part</Link> against a model in the registry, or{" "}
          <Link href="/kiro">use Second Wind in Kiro</Link>.
        </p>
      </section>

      <Figures />
    </>
  );
}
