"use client";

import { useState } from "react";
import type { Payment } from "@/lib/types";
import { money } from "@/lib/pricing";
import { formatDate } from "@/lib/format";
import { toast } from "@/lib/store";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Feedback";
import { DefinitionRows } from "@/components/ui/Layout";
import { Dialog } from "@/components/ui/Dialog";
import { KIND_LABEL, downloadText, paymentRef, receiptDate, receiptFileName, receiptText } from "./receipt";
import s from "./AccountLists.module.css";

/** The account's payments as hairline rows; each opens a printable receipt with a .txt download. */
export function PaymentsList({ payments }: { payments: Payment[] }) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<Payment | null>(null);

  if (!payments.length) {
    return (
      <p className={s.none}>
        <span className={s.noneText}>No payments yet. Refills, autopay charges, add-ons and orders appear here, each with a receipt.</span>
      </p>
    );
  }

  return (
    <>
      <table className={`${s.table} ${s.payments}`}>
        <caption className="visually-hidden">Payments on this account, newest first</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Number</th>
            <th scope="col">Paid with</th>
            <th scope="col" className={s.num}>
              Amount
            </th>
            <th scope="col">
              <span className="visually-hidden">Receipt</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => (
            <tr key={p.id}>
              <td className={s.date}>{formatDate(p.createdAt)}</td>
              <td className={s.desc}>
                <span className={s.strong}>{p.description}</span>
                <span className={s.kind}>{KIND_LABEL[p.kind]}</span>
              </td>
              <td className={s.mono}>{p.number ?? <span className={s.dim}>Whole account</span>}</td>
              <td className={s.method}>{p.method}</td>
              <td className={`${s.num} ${s.amount}`}>{money(p.amount, { cents: true })}</td>
              <td className={s.action}>
                <Button
                  size="sm"
                  variant="quiet"
                  data-receipt={paymentRef(p)}
                  aria-label={`Receipt for ${p.description}, ${formatDate(p.createdAt)}`}
                  onClick={() => {
                    setShown(p);
                    setOpen(true);
                  }}
                >
                  Receipt
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Receipt"
        footer={
          shown && (
            <>
              <Button variant="quiet" onClick={() => setOpen(false)}>
                Close
              </Button>
              <Button
                id="download-receipt"
                icon="download"
                onClick={() => {
                  downloadText(receiptFileName(shown), receiptText(shown));
                  toast(`Receipt ${paymentRef(shown)} downloaded.`, "success");
                }}
              >
                Download
              </Button>
            </>
          )
        }
      >
        {shown && <ReceiptBody payment={shown} />}
      </Dialog>
    </>
  );
}

export function ReceiptBody({ payment: p }: { payment: Payment }) {
  return (
    <div className={s.receipt}>
      <div className={s.receiptHead}>
        <span className={s.receiptBrand}>UtkarshMobile · Receipt</span>
        <Badge>Sample</Badge>
      </div>
      <p className={s.receiptAmount}>{money(p.amount, { cents: true })}</p>
      <p className={s.receiptDesc}>{p.description}</p>
      <DefinitionRows
        rows={[
          { label: "Receipt", value: paymentRef(p) },
          { label: "Date", value: receiptDate(p.createdAt) },
          { label: "Type", value: KIND_LABEL[p.kind] },
          ...(p.number ? [{ label: "Number", value: p.number }] : []),
          { label: "Paid with", value: p.method },
        ]}
        total={{ label: "Total paid", value: money(p.amount, { cents: true }) }}
      />
      <p className={s.receiptNote}>Sample receipt from a demo website. No money was charged.</p>
    </div>
  );
}
