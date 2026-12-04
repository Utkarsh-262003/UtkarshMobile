"use client";

import Link from "next/link";
import { useState } from "react";
import { checkImei, type DeviceCheck } from "@/lib/data/devices";
import { TEST } from "@/lib/data/test-values";
import { TextField, TestValue } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import s from "./PhoneCheck.module.css";

/** Compact IMEI check for the home page; the full flow lives at /bring-your-phone. */
export function PhoneCheck() {
  const [imei, setImei] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DeviceCheck | null>(null);

  const run = (v: string) => {
    const r = checkImei(v);
    if (!r.ok) {
      setResult(null);
      setError(r.message);
      return;
    }
    setError(null);
    setResult(r.result);
  };

  return (
    <div className={s.tool}>
      <h3 className={s.title}>Will my phone work?</h3>
      <p className={s.text}>Dial *#06# to show your 15-digit IMEI, then enter it here.</p>
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          run(imei);
        }}
      >
        <TextField label="IMEI" hideLabel mono inputMode="numeric" maxLength={17} placeholder="15-digit IMEI" value={imei} onChange={(e) => setImei(e.target.value)} error={error} />
        <Button type="submit" variant="secondary">
          Check
        </Button>
      </form>
      <TestValue
        values={[
          { value: TEST.imei.iphone, label: "iPhone" },
          { value: TEST.imei.older4g, label: "older 4G phone" },
          { value: TEST.imei.locked, label: "locked phone" },
        ]}
        onUse={(v) => {
          setImei(v);
          run(v);
        }}
      />
      <div className={s.out} aria-live="polite">
        {result && (
          <>
            <p className={`${s.verdict} ${s[result.verdict]}`}>
              <Icon name={result.verdict === "compatible" ? "check" : "alert"} size={20} />
              {result.headline}
            </p>
            <p className={s.text}>{result.detail}</p>
            <Link href={`/bring-your-phone?imei=${result.imei}`} className={s.more}>
              See the full result <Icon name="arrowRight" size={14} />
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
