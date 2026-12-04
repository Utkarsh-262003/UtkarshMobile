"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import s from "./Reveal.module.css";

/** Fades content up once when it scrolls into view. Content is visible without JS and with reduced motion. */
export function Reveal({ children, delay = 0, as: As = "div", className }: { children: ReactNode; delay?: number; as?: "div" | "section" | "li"; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"static" | "hidden" | "shown">("static");
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.9) return; // already on screen: never hide it
    setState("hidden");
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setState("shown");
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <As ref={ref as never} className={[s.reveal, s[state], className ?? ""].join(" ")} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </As>
  );
}
