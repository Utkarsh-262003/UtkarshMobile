"use client";

import { useEffect, useState } from "react";
import s from "./FlapText.module.css";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/**
 * Split-flap departures-board text. Characters shuffle, then settle left to right.
 * Static text for reduced motion. The final text is always in the accessible name.
 */
export function FlapText({ text, delay = 0 }: { text: string; delay?: number }) {
  const target = text.toUpperCase();
  const [shown, setShown] = useState(target);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(target);
      return;
    }
    let frame = 0;
    const settleAt = (i: number) => 4 + i * 1.6 + delay / 40;
    const timer = window.setInterval(() => {
      frame += 1;
      const next = [...target]
        .map((c, i) => (c === " " || frame >= settleAt(i) ? c : CHARS[(frame * 7 + i * 13) % CHARS.length]))
        .join("");
      setShown(next);
      if (frame >= settleAt(target.length - 1)) window.clearInterval(timer);
    }, 40);
    return () => window.clearInterval(timer);
  }, [target, delay]);

  // Group characters into words so lines only break between words, never inside one.
  const words: { start: number; text: string }[] = [];
  let i = 0;
  for (const w of target.split(" ")) {
    words.push({ start: i, text: shown.slice(i, i + w.length) });
    i += w.length + 1;
  }
  return (
    <span className={s.flaps} aria-label={target} role="text">
      {words.map((w) => (
        <span key={w.start} className={s.word} aria-hidden>
          {[...w.text].map((c, j) => (
            <span key={j} className={s.flap}>
              {c}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
