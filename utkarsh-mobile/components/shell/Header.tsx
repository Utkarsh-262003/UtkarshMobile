"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAppState, useHydrated } from "@/lib/store";
import { resetDemo } from "@/lib/actions";
import { MAIN_NAV, SITE_LINES, UTILITY_NAV } from "@/lib/routes";
import { firstName } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "./ThemeToggle";
import { Logo } from "./Logo";
import s from "./Header.module.css";

export function Header() {
  const pathname = usePathname();
  const state = useAppState();
  const hydrated = useHydrated();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const cartCount = hydrated ? state.cart.lines.length : 0;
  const user = hydrated ? state.user : null;

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));

  return (
    <>
      <div className={s.sampleBar}>
        <div className={`wrap ${s.sampleInner}`}>
          <p className={s.sampleText}>
            <span className={s.sampleDot} aria-hidden />
            <span>
              Sample build<span className={s.hideSm}>: plans, prices, coverage and accounts are demo data, saved only in this browser</span>
            </span>
          </p>
          <nav className={s.utility} aria-label="Utility">
            {UTILITY_NAV.map((l) => (
              <Link key={l.href} href={l.href} className={s.utilLink} aria-current={isActive(l.href) ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
            <button type="button" className={s.utilLink} onClick={() => setConfirmReset(true)}>
              Reset demo
            </button>
          </nav>
        </div>
      </div>

      <header className={s.header}>
        <div className={`wrap ${s.bar}`}>
          <Link href="/" className={s.logoLink} aria-label="UtkarshMobile home">
            <Logo />
          </Link>
          <nav className={s.nav} aria-label="Main">
            {MAIN_NAV.map((l) => (
              <Link key={l.href} href={l.href} className={s.navLink} aria-current={isActive(l.href) ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className={s.tools}>
            <span className={s.themeWrap}>
              <ThemeToggle />
            </span>
            <Link href={user ? "/account" : "/sign-in"} className={`${s.tool} ${s.accountTool}`} aria-label={user ? `My account (${user.name})` : "Sign in"}>
              <Icon name="user" size={18} />
              <span className={s.toolText}>{user ? firstName(user.name) : "Sign in"}</span>
            </Link>
            <Link href="/cart" className={`${s.tool} ${s.cart}`} aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "line" : "lines"}`}>
              <Icon name="bag" size={18} />
              <span className={s.count} aria-hidden>
                {cartCount}
              </span>
            </Link>
            <button type="button" className={`${s.tool} ${s.menuBtn}`} aria-expanded={menuOpen} aria-controls="site-menu" aria-label={menuOpen ? "Close menu" : "Menu"} onClick={() => setMenuOpen((o) => !o)}>
              <Icon name={menuOpen ? "x" : "menu"} size={18} />
              <span className={s.toolText} aria-hidden>
                Menu
              </span>
            </button>
          </div>
        </div>

        <div id="site-menu" className={s.menu} hidden={!menuOpen}>
          <div className={`wrap ${s.menuInner}`}>
            {SITE_LINES.map((line) => (
              <div key={line.name} className={s.menuLine} style={{ ["--c" as string]: `var(${line.color})` }}>
                <p className={s.menuLineName}>{line.name}</p>
                <ul className={s.menuStops}>
                  {line.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={s.menuStop} aria-current={isActive(l.href) ? "page" : undefined}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className={s.menuFoot}>
              <ThemeToggle />
              <button type="button" className={s.utilLink} onClick={() => setConfirmReset(true)}>
                Reset demo data
              </button>
            </div>
          </div>
        </div>
      </header>

      <Dialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset the demo?"
        footer={
          <>
            <Button variant="quiet" onClick={() => setConfirmReset(false)}>
              Keep my data
            </Button>
            <Button
              variant="wine"
              onClick={() => {
                resetDemo();
                setConfirmReset(false);
              }}
            >
              Reset everything
            </Button>
          </>
        }
      >
        <p>This clears the cart, the signed-in account, orders, payments, activations and applications saved in this browser. Your theme choice stays.</p>
      </Dialog>
    </>
  );
}
