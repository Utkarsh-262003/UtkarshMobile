"use client";

import { useAppState, useHydrated } from "@/lib/store";
import { LineBuilder } from "@/components/ui/LineBuilder";
import { Button } from "@/components/ui/Button";
import s from "./PlansBuilder.module.css";

/**
 * The shared LineBuilder, started from the cart once browser state is readable.
 * Its key follows the cart's plans, so a line added elsewhere on the page shows up here
 * instead of being dropped the next time the builder saves.
 */
export function PlansBuilder() {
  const state = useAppState();
  const hydrated = useHydrated();
  const lines = hydrated ? state.cart.lines : [];
  const fromCart = lines.length > 0;
  const key = fromCart ? `cart:${lines.map((l) => l.planId).join(",")}:${state.cart.autopay ? 1 : 0}` : "fresh";

  return (
    <div className={s.wrap}>
      <LineBuilder key={key} initialPlans={fromCart ? lines.map((l) => l.planId) : undefined} initialAutopay={fromCart ? state.cart.autopay : true} />
      <div className={s.status} aria-live="polite">
        {!hydrated ? null : fromCart ? (
          <>
            <p className={s.note}>
              Started from the {lines.length} {lines.length === 1 ? "line" : "lines"} in your cart. Saving here changes their plans and keeps any phones and numbers already on them.
            </p>
            <Button href="/cart" variant="quiet" size="sm" iconEnd="arrowRight">
              Go to cart
            </Button>
          </>
        ) : (
          <p className={s.note}>Two lines to start. Change a plan, add or remove lines, then add them to your cart. Nothing is charged until checkout.</p>
        )}
      </div>
    </div>
  );
}
