import Link from "next/link";
import type { Activation, Order, Tone } from "@/lib/types";
import { getPlan } from "@/lib/data/plans";
import { money } from "@/lib/pricing";
import { formatDate, plural } from "@/lib/format";
import { Badge, RouteDot } from "@/components/ui/Feedback";
import s from "./AccountLists.module.css";

const ORDER_TONE: Record<Order["status"], Tone> = { confirmed: "neutral", shipped: "warning", delivered: "success" };

export function OrdersList({ orders, activations }: { orders: Order[]; activations: Activation[] }) {
  return (
    <div className={s.stack}>
      {orders.length ? (
        <table className={`${s.table} ${s.orders}`}>
          <caption className="visually-hidden">Orders on this account, newest first</caption>
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col">Date</th>
              <th scope="col">Status</th>
              <th scope="col">Numbers</th>
              <th scope="col" className={s.num}>
                Monthly
              </th>
              <th scope="col" className={s.num}>
                Paid
              </th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td className={s.mono}>
                  <span className={s.strong}>{o.id}</span>
                </td>
                <td className={s.date}>{formatDate(o.createdAt)}</td>
                <td>
                  <Badge tone={ORDER_TONE[o.status]}>{o.status}</Badge>
                </td>
                <td className={s.desc}>
                  <span className={s.numbers}>
                    {o.numbers.map((n) => (
                      <span key={n} className={s.mono}>
                        {n}
                      </span>
                    ))}
                  </span>
                  <span className={s.kind}>{plural(o.lines.length, "line")}</span>
                </td>
                <td className={`${s.num} ${s.mono}`}>{money(o.totals.monthly)}/mo</td>
                <td className={`${s.num} ${s.amount}`}>{money(o.totals.dueToday, { cents: true })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className={s.none}>
          <span className={s.noneText}>
          No orders yet. Lines you buy from{" "}
          <Link href="/plans" className={s.link}>
            Plans
          </Link>{" "}
          or{" "}
          <Link href="/phones" className={s.link}>
            Phones
          </Link>{" "}
          show up here with their order number.
          </span>
        </p>
      )}

      {activations.length > 0 && (
        <div>
          <h3 className={s.subhead}>SIM activations</h3>
          <ul className={s.simple}>
            {activations.map((a) => (
              <li key={a.id}>
                <RouteDot planId={a.planId} />
                <span className={s.mono}>{a.number}</span>
                <span className={s.dim}>
                  {getPlan(a.planId).name} · {a.sim === "esim" ? "eSIM" : "SIM card"}
                  {a.ported ? " · number transferred" : ""}
                </span>
                <span className={s.simpleDate}>{formatDate(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
