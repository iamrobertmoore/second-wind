import type { Metadata } from "next";
import { FitForm } from "../../components/FitForm";
import { devices } from "../../lib/data";

export const metadata: Metadata = { title: "Check a part" };

export default function CheckPage() {
  return (
    <>
      <h1>Check a part</h1>
      <p className="explainer page-intro">
        Pick your device and its type. Then describe the part in the listing. The check runs in your browser, with the
        same rules Second Wind uses everywhere. Nothing you type is sent anywhere.
      </p>
      <FitForm devices={devices} />
    </>
  );
}
