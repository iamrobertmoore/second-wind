import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Second Wind", template: "%s | Second Wind" },
  description:
    "Second Wind brings abandoned electronics back to life: it checks by explicit rules whether a replacement part fits your exact unit.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <a className="skip" href="#main">
          Skip to the content
        </a>
        <header className="site-header">
          <strong>Second Wind</strong>
          <nav aria-label="Main">
            <ul>
              <li><Link href="/">Home</Link></li>
              <li><Link href="/check">Check a part</Link></li>
              <li><Link href="/kiro">Use it in Kiro</Link></li>
            </ul>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <p>No tracking. Nothing you type here leaves your browser.</p>
        </footer>
      </body>
    </html>
  );
}
