/*
 * Receipt helpers shared by the account payments list and the refill wizard.
 * Client only: the download touches the DOM.
 */
import type { Payment, PaymentKind } from "@/lib/types";
import { money } from "@/lib/pricing";

export const KIND_LABEL: Record<PaymentKind, string> = {
  order: "Order",
  refill: "Refill",
  autopay: "Autopay",
  "add-on": "Data add-on",
};

/** A short, stable reference derived from the payment id, e.g. "RC-4821-7730" (digits only, easy to read aloud). */
export function paymentRef(p: Pick<Payment, "id">): string {
  let h = 2166136261;
  for (const c of p.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const d = String(h % 100_000_000).padStart(8, "0");
  return `RC-${d.slice(0, 4)}-${d.slice(4)}`;
}

/** "Nov 16, 2026, 4:23 PM": receipts always carry the year. */
export function receiptDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

/** Plain-text receipt used for the .txt download and for printing. */
export function receiptText(p: Payment, extra: { label: string; value: string }[] = []): string {
  const rule = "-".repeat(44);
  const row = (label: string, value: string) => `${label.padEnd(14, " ")}${value}`;
  return [
    "UTKARSHMOBILE · RECEIPT (SAMPLE)",
    rule,
    row("Receipt", paymentRef(p)),
    row("Date", receiptDate(p.createdAt)),
    row("Description", p.description),
    row("Type", KIND_LABEL[p.kind]),
    ...(p.number ? [row("Number", p.number)] : []),
    row("Paid with", p.method),
    ...extra.map((e) => row(e.label, e.value)),
    rule,
    row("Total", money(p.amount, { cents: true })),
    rule,
    "Sample receipt from a demo website. No money was charged.",
    "",
  ].join("\n");
}

export function receiptFileName(p: Payment): string {
  return `utkarshmobile-receipt-${paymentRef(p)}.txt`;
}

/** Saves text as a file through a Blob and a temporary object URL. */
export function downloadText(fileName: string, text: string): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
