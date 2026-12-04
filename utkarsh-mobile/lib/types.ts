/* Shared domain types. Everything here is sample/demo data kept in localStorage. */

export type PlanId = "local" | "metro" | "express" | "first";
export type SimType = "esim" | "psim";
export type Tone = "neutral" | "success" | "warning" | "error";

export interface Plan {
  id: PlanId;
  name: string;
  /** Short line under the name, e.g. "Light use, lowest bill." */
  tagline: string;
  /** List price per line per month, before multi-line and autopay discounts. */
  price: number;
  /** High-speed data in GB; null = unlimited. */
  dataGB: number | null;
  hotspotGB: number;
  /** Route colour token name, used as var(--route-<id>). */
  color: `--route-${PlanId}`;
  features: string[];
  /** Plain-English conditions shown next to the price. */
  conditions: string[];
}

export interface PhoneColor {
  id: string;
  name: string;
  hex: string;
}

export interface Phone {
  id: string;
  brand: "Apple" | "Samsung" | "Google" | "Motorola";
  name: string;
  /** Starting price (lowest storage). */
  price: number;
  storage: { gb: number; price: number }[];
  colors: PhoneColor[];
  screen: string;
  camera: string;
  battery: string;
  esim: boolean;
  fiveG: boolean;
  summary: string;
  /** Shape hint for the SVG illustration. */
  shape: "iphone" | "galaxy" | "pixel" | "moto";
}

/* ---------- cart ---------- */
export interface CartPhone {
  phoneId: string;
  colorId: string;
  storageGB: number;
  price: number;
}

export interface PortIn {
  number: string;
  carrier: string;
  accountNumber: string;
  pin: string;
}

export interface CartLine {
  id: string;
  planId: PlanId;
  sim: SimType;
  /** A phone bought with this line, or null when bringing your own. */
  phone: CartPhone | null;
  /** IMEI checked for bring-your-own (optional). */
  byodImei?: string;
  /** null = new number. */
  port: PortIn | null;
}

export interface Cart {
  lines: CartLine[];
  autopay: boolean;
}

/* ---------- account ---------- */
export type LineStatus = "active" | "pending-activation" | "porting" | "suspended";

export interface AccountLine {
  id: string;
  number: string;
  label: string;
  planId: PlanId;
  sim: SimType;
  status: LineStatus;
  dataUsedGB: number;
  hotspotUsedGB: number;
  addOnGB: number;
  /** ISO date the current cycle renews. */
  renewsOn: string;
  autopay: boolean;
  phoneName: string;
  iccid?: string;
  imei?: string;
}

export interface User {
  name: string;
  email: string;
  since: string;
}

export interface Address {
  name: string;
  street: string;
  city: string;
  state: string;
  zip: string;
}

export interface OrderTotals {
  monthly: number;
  devices: number;
  tax: number;
  dueToday: number;
}

export interface Order {
  id: string;
  createdAt: string;
  lines: CartLine[];
  autopay: boolean;
  totals: OrderTotals;
  shipping: Address;
  email: string;
  status: "confirmed" | "shipped" | "delivered";
  /** Account line numbers created by this order. */
  numbers: string[];
}

export type PaymentKind = "order" | "refill" | "autopay" | "add-on";

export interface Payment {
  id: string;
  createdAt: string;
  kind: PaymentKind;
  amount: number;
  number?: string;
  method: string;
  description: string;
}

export interface Activation {
  id: string;
  createdAt: string;
  number: string;
  planId: PlanId;
  sim: SimType;
  iccid?: string;
  imei: string;
  ported: boolean;
}

export type LifelineStatus = "received" | "in-review" | "needs-documents" | "approved";

export interface LifelineApplication {
  id: string;
  /** Reference shown to the customer, e.g. LL-4821-73. */
  ref: string;
  createdAt: string;
  name: string;
  email: string;
  state: string;
  program: string;
  householdSize: number;
  status: LifelineStatus;
}

export interface AgentSession {
  id: string;
  name: string;
  store: string;
}

export interface AgentSale {
  id: string;
  createdAt: string;
  agentId: string;
  customer: string;
  planId: PlanId;
  lines: number;
  monthly: number;
  commission: number;
}

export interface AgentApplication {
  id: string;
  createdAt: string;
  business: string;
  contact: string;
  email: string;
  city: string;
  ref: string;
}

export interface SupportTicket {
  id: string;
  ref: string;
  createdAt: string;
  topic: string;
  name: string;
  email: string;
  message: string;
  status: "open" | "answered";
}

export interface ChatMessage {
  id: string;
  from: "you" | "assistant";
  text: string;
  links?: { label: string; href: string }[];
}

export interface Toast {
  id: string;
  text: string;
  tone: Tone;
}

/** A signed-out account's saved data, kept so each email has its own lines and history. */
export interface AccountData {
  user: User;
  lines: AccountLine[];
  orders: Order[];
  payments: Payment[];
  activations: Activation[];
}

export interface AppState {
  version: 1;
  cart: Cart;
  user: User | null;
  /** Email that owns the lines/orders/payments/activations currently in state. */
  accountEmail: string | null;
  /** Other accounts' data, swapped in when that email signs in. */
  accounts: Record<string, AccountData>;
  lines: AccountLine[];
  orders: Order[];
  payments: Payment[];
  activations: Activation[];
  lifeline: LifelineApplication[];
  agent: AgentSession | null;
  agentSales: AgentSale[];
  agentApplications: AgentApplication[];
  tickets: SupportTicket[];
  /** Capped at the last 40 messages. */
  chat: ChatMessage[];
}
