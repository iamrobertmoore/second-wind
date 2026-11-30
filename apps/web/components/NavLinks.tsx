"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", long: "Home", short: "Home" },
  { href: "/check", long: "Check a part", short: "Check" },
  { href: "/kiro", long: "Use it in Kiro", short: "Kiro" },
] as const;

/** The main nav. The link for the page you are on says so with aria-current. */
export function NavLinks() {
  const path = usePathname().replace(/\/+$/, "") || "/";
  return (
    <nav aria-label="Main">
      <ul>
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} {...(path === l.href ? { "aria-current": "page" as const } : {})}>
              <span className="nav-long">{l.long}</span>
              <span className="nav-short">{l.short}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
