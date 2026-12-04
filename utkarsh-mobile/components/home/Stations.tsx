"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import s from "./Stations.module.css";

const STOPS = [
  { n: "01", title: "Check your ZIP", text: "See 5G and LTE where you live and work.", href: "/coverage", cta: "Coverage board" },
  { n: "02", title: "Check your phone", text: "Enter the IMEI. Dial *#06# to find it.", href: "/bring-your-phone", cta: "IMEI check" },
  { n: "03", title: "Route your lines", text: "One plan per line, total shown up front.", href: "/plans", cta: "Line builder" },
  { n: "04", title: "Activate", text: "eSIM in minutes, or a SIM card by mail.", href: "/activate", cta: "Activate" },
];

/** Switching steps as stations; the route line draws itself when scrolled into view. */
export function Stations() {
  const ref = useRef<HTMLOListElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOn(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <ol ref={ref} className={`${s.track} ${on ? s.on : ""}`}>
      <li className={s.rail} aria-hidden>
        <span />
      </li>
      {STOPS.map((stop, i) => (
        <li key={stop.n} className={s.stop} style={{ transitionDelay: `${i * 220}ms` }}>
          <span className={s.station} aria-hidden />
          <span className={s.n}>Stop {stop.n}</span>
          <h3 className={s.title}>{stop.title}</h3>
          <p className={s.text}>{stop.text}</p>
          <Link href={stop.href} className={s.link}>
            {stop.cta}
          </Link>
        </li>
      ))}
    </ol>
  );
}
