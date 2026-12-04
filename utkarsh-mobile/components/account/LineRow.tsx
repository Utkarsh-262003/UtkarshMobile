"use client";

import { useState, type FormEvent } from "react";
import type { AccountLine, LineStatus, PlanId, Tone } from "@/lib/types";
import { PLANS, dataLabel, getPlan } from "@/lib/data/plans";
import { AUTOPAY_DISCOUNT, MULTI_LINE_DISCOUNT, MULTI_LINE_MIN, money, perLinePrice } from "@/lib/pricing";
import { daysUntil, formatDate, plural } from "@/lib/format";
import { onlyDigits, TEST } from "@/lib/data/test-values";
import { toast } from "@/lib/store";
import { DATA_ADD_ONS, buyDataAddOn, changePlan, completeLineSetup, renameLine, setLineAutopay, setLineStatus } from "@/lib/actions";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { TextField } from "@/components/ui/Field";
import { ChoiceList, Toggle } from "@/components/ui/Controls";
import { Badge, Meter, RouteDot } from "@/components/ui/Feedback";
import { Dialog } from "@/components/ui/Dialog";
import { QrCode } from "@/components/ui/QrCode";
import s from "./LineRow.module.css";

const STATUS: Record<LineStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "success" },
  "pending-activation": { label: "Pending activation", tone: "warning" },
  porting: { label: "Porting", tone: "neutral" },
  suspended: { label: "Suspended", tone: "error" },
};

const NOTE: Partial<Record<LineStatus, string>> = {
  suspended: "Calls, texts and data are paused. The number stays yours: restore it here, or pay a refill and it comes back on.",
  "pending-activation": "This SIM card is on its way. Activate it when it arrives and service starts straight away.",
  porting: "We're moving this number over from your previous carrier. In this demo you can finish the transfer with one click.",
};

/** Sample eSIM code for a line. The test number keeps the code listed in TEST. */
function esimCode(line: AccountLine): string {
  const d = onlyDigits(line.number);
  if (d === onlyDigits(TEST.phone)) return TEST.esimCode;
  return `UM-ESIM-${d.slice(3, 7)}-${d.slice(6)}0`;
}

type Which = "plan" | "data" | "status" | "esim" | null;

/** One-click sample name for the rename field (TEST has no line-name value). */
const SAMPLE_LINE_NAME = "Work phone";

export function LineRow({ line, index, lineCount }: { line: AccountLine; index: number; lineCount: number }) {
  const plan = getPlan(line.planId);
  const price = perLinePrice(line.planId, lineCount, line.autopay);
  const days = daysUntil(line.renewsOn);
  const renews = formatDate(line.renewsOn, { month: "short", day: "numeric" });
  const status = STATUS[line.status];
  const capped = plan.dataGB !== null;

  const [which, setWhich] = useState<Which>(null);
  const [planChoice, setPlanChoice] = useState<PlanId>(line.planId);
  const [dataChoice, setDataChoice] = useState<string>(String(DATA_ADD_ONS[1].gb));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(line.label);
  const [draftError, setDraftError] = useState<string | null>(null);

  const close = () => setWhich(null);

  function openPlan() {
    setPlanChoice(line.planId);
    setWhich("plan");
  }

  function startRename() {
    setDraft(line.label);
    setDraftError(null);
    setEditing(true);
  }

  function saveRename(e: FormEvent) {
    e.preventDefault();
    const v = draft.trim();
    if (!v) return setDraftError("Give the line a name, for example “Work phone”.");
    if (v !== line.label) {
      renameLine(line.id, v);
      toast(`Renamed to “${v.slice(0, 40)}”.`, "success");
    }
    setEditing(false);
  }

  const chosenPlan = getPlan(planChoice);
  const addOn = DATA_ADD_ONS.find((a) => String(a.gb) === dataChoice) ?? DATA_ADD_ONS[0];
  const suspended = line.status === "suspended";
  const canSuspend = line.status === "active" || suspended;

  const discounts = [
    lineCount >= MULTI_LINE_MIN ? `${money(MULTI_LINE_DISCOUNT)} multi-line discount` : null,
    line.autopay ? `${money(AUTOPAY_DISCOUNT)} autopay discount` : null,
  ].filter(Boolean);

  return (
    <li className={s.line} style={{ ["--c" as string]: `var(--route-${line.planId})` }} aria-labelledby={`${line.id}-label`}>
      <div className={s.head}>
        <span className={s.marker} aria-hidden>
          <span className={s.ring} />
          <span className={s.ln}>L{index + 1}</span>
        </span>
        <div className={s.identity}>
          {editing ? (
            <form className={s.rename} onSubmit={saveRename} noValidate>
              <TextField
                label={`New name for ${line.label}`}
                hideLabel
                value={draft}
                maxLength={40}
                autoFocus
                error={draftError}
                testValue={{ value: SAMPLE_LINE_NAME, onUse: (v) => (setDraft(v), setDraftError(null)) }}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setEditing(false);
                }}
                className={s.renameField}
              />
              <div className={s.renameActions}>
                <Button type="submit" size="sm">
                  Save
                </Button>
                <Button size="sm" variant="quiet" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <div className={s.titleRow}>
              <h3 className={s.label} id={`${line.id}-label`}>
                {line.label}
              </h3>
              <button type="button" className={s.renameBtn} onClick={startRename} aria-label={`Rename ${line.label}`}>
                Rename
              </button>
            </div>
          )}
          <p className={s.meta}>
            <span className={s.number}>{line.number}</span>
            <span className={s.sep} aria-hidden>
              ·
            </span>
            <span>{line.sim === "esim" ? "eSIM" : "SIM card"}</span>
            <span className={s.sep} aria-hidden>
              ·
            </span>
            <span>{line.phoneName}</span>
          </p>
        </div>
        <span className={s.badge}>
          <Badge tone={status.tone}>{status.label}</Badge>
        </span>
      </div>

      <div className={s.body}>
        <div className={s.facts}>
          <dl className={s.factRows}>
            <div>
              <dt>Plan</dt>
              <dd className={s.planCell}>
                <RouteDot planId={line.planId} shape="line" />
                <span className={s.planName}>{plan.name}</span>
                <span className={s.price}>{money(price)}/mo</span>
              </dd>
            </div>
            <div>
              <dt>Renews</dt>
              <dd>
                {line.status === "suspended" ? "Paused" : days === 0 ? "Today" : `In ${plural(days, "day")}`}
                <span className={s.dim}> · {renews}</span>
              </dd>
            </div>
          </dl>
          <div className={s.autopay}>
            <Toggle
              label="Autopay"
              detail={line.autopay ? `Pays ${money(price)} on ${renews}, ${money(AUTOPAY_DISCOUNT)} off` : `Turn on for ${money(AUTOPAY_DISCOUNT)} off this line`}
              checked={line.autopay}
              onChange={(v) => setLineAutopay(line.id, v)}
            />
          </div>
        </div>
        <div className={s.usage}>
          <Meter label={line.addOnGB ? `Data, with ${line.addOnGB} GB added` : "Data"} used={line.dataUsedGB} total={capped ? plan.dataGB! + line.addOnGB : null} planId={line.planId} />
          {plan.hotspotGB > 0 ? (
            <Meter label="Hotspot" used={line.hotspotUsedGB} total={plan.hotspotGB} planId={line.planId} />
          ) : (
            <p className={s.noHotspot}>Hotspot isn&rsquo;t included on {plan.name}.</p>
          )}
          <p className={s.sample}>Sample usage for this cycle</p>
        </div>
      </div>

      {NOTE[line.status] && (
        <p className={s.note}>
          <Icon name="info" size={18} />
          <span>{NOTE[line.status]}</span>
        </p>
      )}

      <div className={s.actions}>
        <div className={s.actionGroup}>
          {line.status === "pending-activation" && (
            <Button href="/activate" size="sm" iconEnd="arrowRight">
              Activate now
            </Button>
          )}
          {line.status === "porting" && (
            <Button size="sm" onClick={() => completeLineSetup(line.id)}>
              Finish transfer (demo)
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={openPlan}>
            Change plan
          </Button>
          {capped && line.status === "active" && (
            <Button size="sm" variant="quiet" icon="plus" onClick={() => setWhich("data")}>
              Add data
            </Button>
          )}
          <Button href={`/refill?number=${onlyDigits(line.number)}`} size="sm" variant="quiet" icon="refresh">
            Refill
          </Button>
          {line.sim === "esim" && (
            <Button size="sm" variant="quiet" icon="qr" onClick={() => setWhich("esim")}>
              Show eSIM code
            </Button>
          )}
        </div>
        {canSuspend && (
          <Button size="sm" variant={suspended ? "secondary" : "quiet"} icon={suspended ? "play" : "pause"} onClick={() => setWhich("status")}>
            {suspended ? "Restore" : "Suspend"}
          </Button>
        )}
      </div>

      {/* ---------- dialogs ---------- */}
      <Dialog
        open={which === "plan"}
        onClose={close}
        title="Change plan"
        footer={
          <>
            <Button variant="quiet" onClick={close}>
              Cancel
            </Button>
            <Button
              disabled={planChoice === line.planId}
              onClick={() => {
                changePlan(line.id, planChoice);
                close();
              }}
            >
              {planChoice === line.planId ? "Current plan" : `Switch to ${chosenPlan.name}`}
            </Button>
          </>
        }
      >
        <div className={s.dialogBody}>
          <p className={s.dialogLead}>
            {line.label} <span className={s.number}>{line.number}</span>
          </p>
          <ChoiceList
            legend="Choose a plan"
            name={`plan-${line.id}`}
            value={planChoice}
            onChange={setPlanChoice}
            options={PLANS.map((p) => ({
              value: p.id,
              title: (
                <>
                  {p.name}
                  {p.id === line.planId && <span className={s.current}> · current</span>}
                </>
              ),
              detail: `${dataLabel(p)} data · ${p.hotspotGB ? `${p.hotspotGB} GB hotspot` : "no hotspot"}`,
              aside: `${money(perLinePrice(p.id, lineCount, line.autopay))}/mo`,
              dot: p.color,
            }))}
          />
          <p className={s.dialogNote}>
            {discounts.length ? `Prices include your ${discounts.join(" and ")}. ` : ""}
            The new plan applies today and this line still renews on {renews}. Sample prices, before taxes.
          </p>
        </div>
      </Dialog>

      <Dialog
        open={which === "data"}
        onClose={close}
        title="Add data"
        footer={
          <>
            <Button variant="quiet" onClick={close}>
              Cancel
            </Button>
            <Button
              icon="plus"
              onClick={() => {
                buyDataAddOn(line.id, addOn.gb, addOn.price);
                close();
              }}
            >
              {`Buy ${addOn.gb} GB · ${money(addOn.price)}`}
            </Button>
          </>
        }
      >
        <div className={s.dialogBody}>
          <p className={s.dialogLead}>
            {line.label} <span className={s.number}>{line.number}</span>
          </p>
          <ChoiceList
            legend="How much extra high-speed data?"
            name={`data-${line.id}`}
            value={dataChoice}
            onChange={setDataChoice}
            options={DATA_ADD_ONS.map((a) => ({
              value: String(a.gb),
              title: `${a.gb} GB`,
              detail: `Adds to this cycle and lasts until ${renews}`,
              aside: money(a.price),
            }))}
          />
          <p className={s.dialogNote}>Charged to Visa •••• 4242, the sample card on this account. No real money moves.</p>
        </div>
      </Dialog>

      <Dialog
        open={which === "status"}
        onClose={close}
        title={suspended ? `Restore ${line.label}?` : `Suspend ${line.label}?`}
        footer={
          <>
            <Button variant="quiet" onClick={close}>
              {suspended ? "Not now" : "Keep it active"}
            </Button>
            <Button
              variant={suspended ? "primary" : "wine"}
              onClick={() => {
                setLineStatus(line.id, suspended ? "active" : "suspended");
                close();
              }}
            >
              {suspended ? "Restore line" : "Suspend line"}
            </Button>
          </>
        }
      >
        <div className={s.dialogBody}>
          {suspended ? (
            <p>
              Calls, texts and data come back on <span className={s.number}>{line.number}</span> straight away. The plan and renewal date stay as they are.
            </p>
          ) : (
            <p>
              Calls, texts and data pause on <span className={s.number}>{line.number}</span> until you restore it. The number stays yours, and you can restore it from this page at any time.
            </p>
          )}
        </div>
      </Dialog>

      {line.sim === "esim" && (
        <Dialog
          open={which === "esim"}
          onClose={close}
          title="eSIM code"
          footer={
            <Button variant="quiet" onClick={close}>
              Done
            </Button>
          }
        >
          <div className={s.esim}>
            <div className={s.qr}>
              <QrCode value={esimCode(line)} size={176} />
            </div>
            <div className={s.esimText}>
              <p className={s.dialogLead}>
                {line.label} <span className={s.number}>{line.number}</span>
              </p>
              <p className={s.code}>{esimCode(line)}</p>
              <ol className={s.steps}>
                <li>On the phone, open Settings, then Mobile or Cellular.</li>
                <li>Choose Add eSIM and scan this code.</li>
                <li>Keep Wi-Fi on until the line shows signal.</li>
              </ol>
              <p className={s.dialogNote}>Sample code: it will not activate a real phone.</p>
            </div>
          </div>
        </Dialog>
      )}
    </li>
  );
}
