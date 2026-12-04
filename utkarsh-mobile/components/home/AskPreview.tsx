"use client";

import { openAssistant } from "@/components/shell/theme";
import { SUGGESTED_QUESTIONS } from "@/lib/assistant";
import { Button } from "@/components/ui/Button";
import s from "./AskPreview.module.css";

/** Letter-style preview of the assistant; every question opens the real assistant. */
export function AskPreview() {
  return (
    <div className={s.letter}>
      <div className={s.msg}>
        <span className={s.who}>You</span>
        <p>Can I keep my number?</p>
      </div>
      <div className={`${s.msg} ${s.them}`}>
        <span className={s.who}>UtkarshMobile</span>
        <p>Yes. Enter your current number at checkout and we request the transfer. Keep your old line active until we confirm.</p>
      </div>
      <div className={s.ask}>
        <p className={s.prompt}>Ask something else:</p>
        <div className={s.chips}>
          {SUGGESTED_QUESTIONS.slice(0, 4).map((q) => (
            <button key={q} type="button" className={s.chip} onClick={() => openAssistant(q)}>
              {q}
            </button>
          ))}
        </div>
        <Button variant="secondary" icon="chat" onClick={() => openAssistant()}>
          Open the assistant
        </Button>
      </div>
    </div>
  );
}
