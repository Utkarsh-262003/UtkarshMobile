/*
 * Every state change in the demo goes through these functions.
 * Client components only. Each action shows a toast where the user should see feedback.
 */
import type {
  AccountLine,
  Activation,
  AgentApplication,
  AgentSale,
  AppState,
  CartLine,
  ChatMessage,
  LifelineApplication,
  LifelineStatus,
  LineStatus,
  Order,
  Payment,
  PlanId,
  PortIn,
  SimType,
  SupportTicket,
  User,
  Address,
} from "./types";
import { INITIAL_STATE, getState, ref, replaceState, setState, toast, uid } from "./store";
import { MAX_LINES, cartTotals, money, quote, round2 } from "./pricing";
import { getPlan } from "./data/plans";
import { getPhone } from "./data/phones";
import { TEST, luhnValid, onlyDigits, formatPhone } from "./data/test-values";
import { addDays, firstName, todayISO } from "./format";

/* ============================== cart ============================== */

export interface NewLineOptions {
  sim?: SimType;
  phone?: CartLine["phone"];
  byodImei?: string;
  port?: PortIn | null;
}

/** Adds a line to the cart. Returns the new line id, or null when the cart already has 5 lines. */
export function addLine(planId: PlanId, opts: NewLineOptions = {}): string | null {
  if (getState().cart.lines.length >= MAX_LINES) {
    toast(`A cart can hold up to ${MAX_LINES} lines.`, "warning");
    return null;
  }
  const line: CartLine = {
    id: uid("cl"),
    planId,
    sim: opts.sim ?? (opts.phone ? "psim" : "esim"),
    phone: opts.phone ?? null,
    byodImei: opts.byodImei,
    port: opts.port ?? null,
  };
  setState((s) => ({ ...s, cart: { ...s.cart, lines: [...s.cart.lines, line] } }));
  const phone = opts.phone ? getPhone(opts.phone.phoneId) : undefined;
  toast(phone ? `${phone.name} on ${getPlan(planId).name} added to your cart.` : `${getPlan(planId).name} line added to your cart.`, "success");
  return line.id;
}

/** Replaces the cart's plans from a line builder, keeping details of lines that still exist. */
export function setCartPlans(planIds: PlanId[], autopay?: boolean): void {
  const ids = planIds.slice(0, MAX_LINES);
  setState((s) => ({
    ...s,
    cart: {
      autopay: autopay ?? s.cart.autopay,
      lines: ids.map((planId, i) => {
        const existing = s.cart.lines[i];
        return existing ? { ...existing, planId } : { id: uid("cl"), planId, sim: "esim", phone: null, port: null };
      }),
    },
  }));
  toast(`${ids.length} ${ids.length === 1 ? "line" : "lines"} in your cart.`, "success");
}

export function updateLine(id: string, patch: Partial<Omit<CartLine, "id">>): void {
  setState((s) => ({ ...s, cart: { ...s.cart, lines: s.cart.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) } }));
}

export function removeLine(id: string): void {
  setState((s) => ({ ...s, cart: { ...s.cart, lines: s.cart.lines.filter((l) => l.id !== id) } }));
}

export function setCartAutopay(autopay: boolean): void {
  setState((s) => ({ ...s, cart: { ...s.cart, autopay } }));
}

export function clearCart(): void {
  setState((s) => ({ ...s, cart: { ...s.cart, lines: [] } }));
}

/* ============================== cards ============================== */

export interface CardInput {
  number: string;
  exp: string;
  cvc: string;
}

export type CardCheck = { ok: true; last4: string; brand: string; label: string } | { ok: false; field: "number" | "exp" | "cvc"; message: string };

/** Sample card check. 4242… succeeds, 4000 0000 0000 0002 is declined. */
export function checkCard(card: CardInput): CardCheck {
  const n = onlyDigits(card.number);
  if (n.length < 13 || n.length > 19 || !luhnValid(n)) return { ok: false, field: "number", message: "That card number isn't valid. Use the test card to continue." };
  if (n === onlyDigits(TEST.declinedCard)) return { ok: false, field: "number", message: "This card was declined (test decline). Try the 4242 test card." };
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(card.exp.trim());
  if (!m) return { ok: false, field: "exp", message: "Use MM/YY, for example 12/30." };
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  const now = new Date();
  if (month < 1 || month > 12 || year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
    return { ok: false, field: "exp", message: "This card has expired." };
  }
  if (!/^\d{3,4}$/.test(card.cvc.trim())) return { ok: false, field: "cvc", message: "The security code is 3 or 4 digits." };
  const brand = n.startsWith("4") ? "Visa" : n.startsWith("5") ? "Mastercard" : n.startsWith("3") ? "Amex" : "Card";
  const last4 = n.slice(-4);
  return { ok: true, last4, brand, label: `${brand} •••• ${last4}` };
}

/* ============================== numbers ============================== */

const AREA: Record<string, string> = { "7": "512", "1": "212", "6": "312", "3": "404", "8": "303", "9": "206", "5": "406", "0": "617", "2": "202", "4": "614" };

/** A new fictional number in the 555-01xx range, unique within the account. */
export function newNumber(zip = "78701"): string {
  const taken = new Set(getState().lines.map((l) => onlyDigits(l.number)));
  const area = AREA[zip[0]] ?? "512";
  for (let i = 0; i < 100; i++) {
    const candidate = `${area}55501${String(Math.floor(Math.random() * 100)).padStart(2, "0")}`;
    if (!taken.has(candidate)) return formatPhone(candidate);
  }
  return formatPhone(`${area}5550199`);
}

/* ============================== auth ============================== */

/**
 * Makes `user` the active account. Each email keeps its own lines, orders, payments and
 * activations: the current account's data is stashed and the incoming email's data (if any) restored.
 */
function switchAccount(s: AppState, user: User): AppState {
  const email = user.email.trim().toLowerCase();
  const current = (s.accountEmail ?? s.user?.email ?? null)?.toLowerCase() ?? null;
  if (current === null || current === email) {
    return { ...s, user: s.user && s.user.email.toLowerCase() === email ? s.user : user, accountEmail: email };
  }
  const accounts = { ...s.accounts };
  const ownerUser = s.user ?? accounts[current]?.user ?? { name: current.split("@")[0], email: current, since: todayISO() };
  accounts[current] = { user: ownerUser, lines: s.lines, orders: s.orders, payments: s.payments, activations: s.activations };
  const saved = accounts[email];
  delete accounts[email];
  return {
    ...s,
    accounts,
    accountEmail: email,
    user: saved?.user ?? user,
    lines: saved?.lines ?? [],
    orders: saved?.orders ?? [],
    payments: saved?.payments ?? [],
    activations: saved?.activations ?? [],
  };
}

function seedDemoLines(): AccountLine[] {
  const renews = addDays(todayISO(), 12);
  return [
    { id: uid("al"), number: TEST.phone, label: "Avery's iPhone", planId: "metro", sim: "esim", status: "active", dataUsedGB: 9.4, hotspotUsedGB: 1.2, addOnGB: 0, renewsOn: renews, autopay: true, phoneName: "iPhone 17", imei: TEST.imei.iphone },
    { id: uid("al"), number: "(512) 555-0168", label: "Sam's Pixel", planId: "local", sim: "psim", status: "active", dataUsedGB: 3.1, hotspotUsedGB: 0, addOnGB: 0, renewsOn: renews, autopay: false, phoneName: "Pixel 9a", imei: TEST.imei.pixel },
  ];
}

function seedDemoPayments(): Payment[] {
  const t = todayISO();
  return [
    { id: uid("pay"), createdAt: addDays(t, -18), kind: "autopay", amount: 23, number: TEST.phone, method: "Visa •••• 4242", description: "Metro · monthly autopay" },
    { id: uid("pay"), createdAt: addDays(t, -18), kind: "refill", amount: 15, number: "(512) 555-0168", method: "Visa •••• 4242", description: "Local · refill" },
    { id: uid("pay"), createdAt: addDays(t, -48), kind: "autopay", amount: 23, number: TEST.phone, method: "Visa •••• 4242", description: "Metro · monthly autopay" },
  ];
}

/** Signs in with the test account and seeds two sample lines if the account has none. */
export function signInDemo(): User {
  const user: User = { name: TEST.account.name, email: TEST.account.email, since: addDays(todayISO(), -75) };
  setState((s) => {
    const t = switchAccount(s, user);
    return { ...t, lines: t.lines.length ? t.lines : seedDemoLines(), payments: t.payments.length ? t.payments : seedDemoPayments() };
  });
  const signedIn = getState().user ?? user;
  toast(`Signed in as ${signedIn.name} (test account).`, "success");
  return signedIn;
}

/**
 * Demo sign-in: any email with a password of 4+ characters works.
 * The test account email signs in to the seeded demo account.
 */
export function signIn(email: string, password: string, name?: string): { ok: true; user: User } | { ok: false; message: string } {
  const e = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return { ok: false, message: "Enter an email address like name@example.com." };
  if (password.length < 4) return { ok: false, message: "Passwords are at least 4 characters in this demo." };
  if (e === TEST.account.email) return { ok: true, user: signInDemo() };
  const fresh: User = { name: name?.trim() || e.split("@")[0], email: e, since: todayISO() };
  setState((s) => switchAccount(s, fresh));
  const user = getState().user ?? fresh;
  toast(`Signed in as ${user.email}.`, "success");
  return { ok: true, user };
}

export function signOut(): void {
  setState((s) => ({ ...s, user: null }));
  toast("Signed out.");
}

/* ============================== checkout ============================== */

export interface PlaceOrderInput {
  name: string;
  email: string;
  shipping: Address;
  card: CardInput;
}

/** Charges the (sample) card, creates account lines and the order, and clears the cart. */
export function placeOrder(input: PlaceOrderInput): { ok: true; order: Order } | { ok: false; field?: "number" | "exp" | "cvc"; message: string } {
  const s = getState();
  if (!s.cart.lines.length) return { ok: false, message: "Your cart is empty." };
  const card = checkCard(input.card);
  if (!card.ok) return { ok: false, field: card.field, message: card.message };

  const totals = cartTotals(s.cart.lines, s.cart.autopay);
  const created: AccountLine[] = [];
  const renews = addDays(todayISO(), 30);
  const fn = firstName(input.name);
  s.cart.lines.forEach((l, i) => {
    const phone = l.phone ? getPhone(l.phone.phoneId) : undefined;
    const number = l.port ? formatPhone(l.port.number) : newNumber(input.shipping.zip);
    const status: LineStatus = l.port ? "porting" : l.sim === "esim" ? "active" : "pending-activation";
    created.push({
      id: uid("al"),
      number,
      label: phone ? `${fn}'s ${phone.name}` : `${fn}'s line ${s.lines.length + i + 1}`,
      planId: l.planId,
      sim: l.sim,
      status,
      dataUsedGB: 0,
      hotspotUsedGB: 0,
      addOnGB: 0,
      renewsOn: renews,
      autopay: s.cart.autopay,
      phoneName: phone?.name ?? "Your own phone",
      imei: l.byodImei,
    });
  });

  const order: Order = {
    id: "UM-" + Math.floor(100000 + Math.random() * 900000),
    createdAt: todayISO(),
    lines: s.cart.lines,
    autopay: s.cart.autopay,
    totals: { monthly: totals.quote.monthly, devices: totals.devices, tax: totals.tax, dueToday: totals.dueToday },
    shipping: input.shipping,
    email: input.email,
    status: "confirmed",
    numbers: created.map((c) => c.number),
  };
  const payment: Payment = {
    id: uid("pay"),
    createdAt: order.createdAt,
    kind: "order",
    amount: totals.dueToday,
    method: card.label,
    description: `Order ${order.id} · ${s.cart.lines.length} ${s.cart.lines.length === 1 ? "line" : "lines"}`,
  };
  setState((prev) => {
    const st = prev.user ? prev : switchAccount(prev, { name: input.name.trim(), email: input.email.trim().toLowerCase(), since: order.createdAt });
    return {
      ...st,
      lines: [...st.lines, ...created],
      orders: [order, ...st.orders],
      payments: [payment, ...st.payments],
      cart: { ...st.cart, lines: [] },
    };
  });
  toast(`Order ${order.id} placed.`, "success");
  return { ok: true, order };
}

/* ============================== account ============================== */

function patchLine(lineId: string, patch: (l: AccountLine) => Partial<AccountLine>) {
  setState((s) => ({ ...s, lines: s.lines.map((l) => (l.id === lineId ? { ...l, ...patch(l) } : l)) }));
}

export function changePlan(lineId: string, planId: PlanId): void {
  patchLine(lineId, () => ({ planId }));
  toast(`Plan changed to ${getPlan(planId).name}. It applies from today (sample).`, "success");
}

export function setLineAutopay(lineId: string, autopay: boolean): void {
  patchLine(lineId, () => ({ autopay }));
  toast(autopay ? "Autopay on: $2 off this line each month." : "Autopay off for this line.");
}

export function renameLine(lineId: string, label: string): void {
  if (!label.trim()) return;
  patchLine(lineId, () => ({ label: label.trim().slice(0, 40) }));
}

export function setLineStatus(lineId: string, status: LineStatus): void {
  patchLine(lineId, () => ({ status }));
  toast(status === "suspended" ? "Line suspended. Calls and data are paused." : "Line is active.", status === "suspended" ? "warning" : "success");
}

export const DATA_ADD_ONS = [
  { gb: 1, price: 5 },
  { gb: 5, price: 15 },
  { gb: 10, price: 25 },
] as const;

export function buyDataAddOn(lineId: string, gb: number, price: number, methodLabel = "Visa •••• 4242"): void {
  const line = getState().lines.find((l) => l.id === lineId);
  if (!line) return;
  setState((s) => ({
    ...s,
    lines: s.lines.map((l) => (l.id === lineId ? { ...l, addOnGB: l.addOnGB + gb } : l)),
    payments: [{ id: uid("pay"), createdAt: todayISO(), kind: "add-on", amount: price, number: line.number, method: methodLabel, description: `${gb} GB data add-on` }, ...s.payments],
  }));
  toast(`${gb} GB added to ${line.number}.`, "success");
}

/** Demo helper: finishes a pending number transfer or SIM activation. */
export function completeLineSetup(lineId: string): void {
  patchLine(lineId, () => ({ status: "active" }));
  toast("Line is active.", "success");
}

/* ============================== refill ============================== */

export interface RefillInput {
  number: string;
  amount: number;
  card: CardInput;
}

/** Pays for a number (signed in or not). If the number is on this account, its cycle renews. */
export function refill(input: RefillInput): { ok: true; payment: Payment } | { ok: false; field?: "number" | "exp" | "cvc" | "phone"; message: string } {
  const digits = onlyDigits(input.number);
  if (digits.length !== 10) return { ok: false, field: "phone", message: "Enter the 10-digit phone number you want to refill." };
  if (!(input.amount > 0)) return { ok: false, message: "Choose an amount." };
  const card = checkCard(input.card);
  if (!card.ok) return { ok: false, field: card.field, message: card.message };
  const number = formatPhone(digits);
  const line = getState().lines.find((l) => onlyDigits(l.number) === digits);
  const payment: Payment = {
    id: uid("pay"),
    createdAt: todayISO(),
    kind: "refill",
    amount: round2(input.amount),
    number,
    method: card.label,
    description: line ? `${getPlan(line.planId).name} · refill` : "Refill",
  };
  setState((s) => ({
    ...s,
    payments: [payment, ...s.payments],
    lines: s.lines.map((l) =>
      l.id === line?.id ? { ...l, renewsOn: addDays(l.renewsOn, 30), status: l.status === "suspended" ? "active" : l.status } : l,
    ),
  }));
  toast(`${money(payment.amount)} refill paid for ${number}.`, "success");
  return { ok: true, payment };
}

/* ============================== activation ============================== */

export interface ActivateInput {
  sim: SimType;
  /** Physical SIM ICCID (19–20 digits). Not needed for eSIM. */
  iccid?: string;
  imei: string;
  planId: PlanId;
  port: PortIn | null;
  zip: string;
  /** Needed when nobody is signed in: creates the account. */
  contact?: { name: string; email: string };
  /** Activate an existing "pending-activation" line from an order instead of creating one. */
  pendingLineId?: string;
}

export function validIccid(v: string): boolean {
  const d = onlyDigits(v);
  return d.startsWith("89") && d.length >= 19 && d.length <= 20 && luhnValid(d);
}

export function activateSim(input: ActivateInput): { ok: true; line: AccountLine; activation: Activation } | { ok: false; message: string } {
  if (input.sim === "psim" && !validIccid(input.iccid ?? "")) return { ok: false, message: "That SIM number (ICCID) isn't valid. It starts with 89 and has 19–20 digits." };
  const s = getState();
  if (!s.user && !input.contact) return { ok: false, message: "Add your name and email to create the account." };
  const pending = input.pendingLineId ? s.lines.find((l) => l.id === input.pendingLineId) : undefined;
  const number = input.port ? formatPhone(input.port.number) : pending?.number ?? newNumber(input.zip);
  const line: AccountLine = pending
    ? { ...pending, number, status: input.port ? "porting" : "active", iccid: input.iccid ? onlyDigits(input.iccid) : undefined, imei: onlyDigits(input.imei), planId: input.planId, sim: input.sim }
    : {
        id: uid("al"),
        number,
        label: `${firstName(s.user?.name ?? input.contact?.name ?? "My")}'s line ${s.lines.length + 1}`,
        planId: input.planId,
        sim: input.sim,
        status: input.port ? "porting" : "active",
        dataUsedGB: 0,
        hotspotUsedGB: 0,
        addOnGB: 0,
        renewsOn: addDays(todayISO(), 30),
        autopay: true,
        phoneName: "Your phone",
        iccid: input.iccid ? onlyDigits(input.iccid) : undefined,
        imei: onlyDigits(input.imei),
      };
  const activation: Activation = {
    id: uid("act"),
    createdAt: todayISO(),
    number: line.number,
    planId: input.planId,
    sim: input.sim,
    iccid: line.iccid,
    imei: onlyDigits(input.imei),
    ported: !!input.port,
  };
  setState((prev) => {
    const st = prev.user ? prev : switchAccount(prev, { name: input.contact!.name.trim(), email: input.contact!.email.trim().toLowerCase(), since: todayISO() });
    return {
      ...st,
      lines: pending && st.lines.some((l) => l.id === pending.id) ? st.lines.map((l) => (l.id === pending.id ? line : l)) : [...st.lines, line],
      activations: [activation, ...st.activations],
    };
  });
  toast(input.port ? `Activated. Moving ${line.number} over, usually within an hour.` : `Activated. Your number is ${line.number}.`, "success");
  return { ok: true, line, activation };
}

/* ============================== lifeline ============================== */

export interface LifelineInput {
  name: string;
  email: string;
  state: string;
  program: string;
  householdSize: number;
}

export function submitLifeline(input: LifelineInput): LifelineApplication {
  const app: LifelineApplication = { id: uid("ll"), ref: ref("LL"), createdAt: todayISO(), status: "received", ...input };
  setState((s) => ({ ...s, lifeline: [app, ...s.lifeline] }));
  toast(`Application received. Reference ${app.ref}.`, "success");
  return app;
}

/** Finds an application by reference. The test reference always resolves to a sample application. */
export function findLifeline(reference: string): LifelineApplication | null {
  const r = reference.trim().toUpperCase();
  const found = getState().lifeline.find((a) => a.ref.toUpperCase() === r);
  if (found) return found;
  if (r === TEST.lifeline.ref) {
    const sample: LifelineApplication = {
      id: uid("ll"),
      ref: TEST.lifeline.ref,
      createdAt: addDays(todayISO(), -3),
      name: TEST.account.name,
      email: TEST.account.email,
      state: "TX",
      program: "SNAP",
      householdSize: 3,
      status: "in-review",
    };
    setState((s) => ({ ...s, lifeline: [sample, ...s.lifeline] }));
    return sample;
  }
  return null;
}

const LIFELINE_NEXT: Record<LifelineStatus, LifelineStatus> = { received: "in-review", "in-review": "approved", "needs-documents": "in-review", approved: "approved" };

/** Demo control: moves an application to its next status. */
export function advanceLifeline(reference: string): LifelineApplication | null {
  const app = findLifeline(reference);
  if (!app) return null;
  const next = { ...app, status: LIFELINE_NEXT[app.status] };
  setState((s) => ({ ...s, lifeline: s.lifeline.map((a) => (a.id === app.id ? next : a)) }));
  return next;
}

/* ============================== agents ============================== */

export function applyAgent(input: Omit<AgentApplication, "id" | "createdAt" | "ref">): AgentApplication {
  const app: AgentApplication = { id: uid("aa"), createdAt: todayISO(), ref: ref("AGT"), ...input };
  setState((s) => ({ ...s, agentApplications: [app, ...s.agentApplications] }));
  toast(`Application sent. Reference ${app.ref}.`, "success");
  return app;
}

function commissionFor(lines: number, monthly: number): number {
  return lines * 10 + Math.round(monthly * 0.1);
}

function seedAgentSales(agentId: string): AgentSale[] {
  const t = todayISO();
  const mk = (days: number, customer: string, planId: PlanId, lines: number): AgentSale => {
    const monthly = quote(Array(lines).fill(planId), true).monthly;
    return { id: uid("as"), createdAt: addDays(t, -days), agentId, customer, planId, lines, monthly, commission: commissionFor(lines, monthly) };
  };
  return [mk(1, "M. Garcia", "metro", 2), mk(3, "D. Okafor", "first", 1), mk(6, "L. Chen", "express", 3), mk(9, "R. Haddad", "local", 1)];
}

/** Demo agent sign-in: the test agent ID + PIN, or any AG-#### with a 4-digit PIN. */
export function agentSignIn(id: string, pin: string): { ok: true } | { ok: false; message: string } {
  const agentId = id.trim().toUpperCase();
  if (!/^AG-\d{4}$/.test(agentId)) return { ok: false, message: "Agent IDs look like AG-2048." };
  if (!/^\d{4}$/.test(pin.trim())) return { ok: false, message: "Your PIN is 4 digits." };
  const isTest = agentId === TEST.agent.id;
  setState((s) => ({
    ...s,
    agent: { id: agentId, name: isTest ? TEST.agent.name : `Agent ${agentId.slice(3)}`, store: isTest ? TEST.agent.store : "Independent retailer" },
    agentSales: s.agentSales.some((x) => x.agentId === agentId) ? s.agentSales : [...seedAgentSales(agentId), ...s.agentSales],
  }));
  toast("Signed in to the agent portal.", "success");
  return { ok: true };
}

export function agentSignOut(): void {
  setState((s) => ({ ...s, agent: null }));
  toast("Signed out of the agent portal.");
}

export function recordAgentSale(input: { customer: string; planId: PlanId; lines: number }): AgentSale | null {
  const agent = getState().agent;
  if (!agent) return null;
  const lines = Math.min(MAX_LINES, Math.max(1, Math.round(input.lines)));
  const monthly = quote(Array(lines).fill(input.planId), true).monthly;
  const sale: AgentSale = { id: uid("as"), createdAt: todayISO(), agentId: agent.id, customer: input.customer.trim(), planId: input.planId, lines, monthly, commission: commissionFor(lines, monthly) };
  setState((s) => ({ ...s, agentSales: [sale, ...s.agentSales] }));
  toast(`Sale recorded: ${money(sale.commission)} commission (sample).`, "success");
  return sale;
}

/* ============================== support ============================== */

export function submitTicket(input: Omit<SupportTicket, "id" | "ref" | "createdAt" | "status">): SupportTicket {
  const ticket: SupportTicket = { id: uid("tk"), ref: ref("UM"), createdAt: todayISO(), status: "open", ...input };
  setState((s) => ({ ...s, tickets: [ticket, ...s.tickets] }));
  toast(`Message sent. Reference ${ticket.ref}.`, "success");
  return ticket;
}

/* ============================== chat ============================== */

export function appendChat(...messages: Omit<ChatMessage, "id">[]): void {
  setState((s) => ({ ...s, chat: [...s.chat, ...messages.map((m) => ({ ...m, id: uid("m") }))].slice(-40) }));
}

export function clearChat(): void {
  setState((s) => ({ ...s, chat: [] }));
}

/* ============================== demo ============================== */

export function resetDemo(): void {
  replaceState(INITIAL_STATE as AppState);
  toast("Demo data reset. Everything is back to a fresh start.");
}
