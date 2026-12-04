"use client";

import { dismissToast, useToasts } from "@/lib/store";
import { Icon } from "@/components/ui/Icon";
import s from "./Toaster.module.css";

export function Toaster() {
  const toasts = useToasts();
  return (
    <div className={s.region} aria-live="polite" aria-relevant="additions">
      {toasts.map((t) => (
        <div key={t.id} className={`${s.toast} ${s[t.tone]}`}>
          <Icon name={t.tone === "success" ? "check" : t.tone === "neutral" ? "info" : "alert"} size={18} className={s.icon} />
          <p className={s.text}>{t.text}</p>
          <button type="button" className={s.close} onClick={() => dismissToast(t.id)} aria-label="Dismiss">
            <Icon name="x" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
