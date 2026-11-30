import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { WordmarkSign } from "../components/Marks";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Second Wind", template: "%s | Second Wind" },
  description:
    "Second Wind brings abandoned electronics back to life: it checks by explicit rules whether a replacement part fits your exact unit.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#AEE1FF" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <head>
        <link rel="preload" href="/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to the content
        </a>
        <header className="site-header">
          <div className="wrap">
            <Link className="wordmark" href="/">
              <WordmarkSign size={30} />
              Second Wind
            </Link>
            <nav aria-label="Main">
              <ul>
                <li>
                  <Link href="/">Home</Link>
                </li>
                <li>
                  <Link href="/check">Check a part</Link>
                </li>
                <li>
                  <Link href="/kiro">Use it in Kiro</Link>
                </li>
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" className="wrap">
          {children}
        </main>
        <footer className="site-footer">
          <div className="wrap">
            <p>No tracking. Nothing you type here leaves your browser.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
