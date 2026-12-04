import Link from "next/link";
import { SITE_LINES } from "@/lib/routes";
import { Logo } from "./Logo";
import s from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={s.footer}>
      <div className={`wrap ${s.top}`}>
        <div className={s.brand}>
          <Logo />
          <p className={s.tag}>Prepaid 5G, one route per line. No contract, no credit check, your number kept.</p>
        </div>
        <nav className={s.lines} aria-label="Site map">
          {SITE_LINES.map((line) => (
            <div key={line.name} className={s.line} style={{ ["--c" as string]: `var(${line.color})` }}>
              <p className={s.lineName}>{line.name}</p>
              <ul className={s.stops}>
                {line.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={s.stop}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className={`wrap ${s.bottom}`}>
        <p>
          UtkarshMobile is a demonstration build. Plans, prices, coverage results, phones, accounts, orders and payments are sample data stored only in this browser. No real
          charges are made.
        </p>
        <p className={s.small}>© 2026 UtkarshMobile demo · Taxes and fees shown at checkout are estimates · 5G requires a compatible phone and is not available everywhere.</p>
      </div>
    </footer>
  );
}
