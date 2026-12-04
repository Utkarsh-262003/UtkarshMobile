export type FaqCategory = "Switching" | "Plans & billing" | "Coverage & phones" | "eSIM & activation" | "Account & refills" | "Lifeline";

export interface Faq {
  id: string;
  category: FaqCategory;
  q: string;
  a: string;
  keywords: string[];
  link?: { label: string; href: string };
}

export const FAQ_CATEGORIES: FaqCategory[] = ["Switching", "Plans & billing", "Coverage & phones", "eSIM & activation", "Account & refills", "Lifeline"];

export const FAQS: Faq[] = [
  { id: "keep-number", category: "Switching", q: "Can I keep my phone number?", a: "Yes. Enter your current number, account number and transfer PIN at checkout or during activation, and we request the transfer. Keep your old line active until we confirm. It usually takes under an hour.", keywords: ["keep", "number", "port", "transfer", "switch"], link: { label: "Start switching", href: "/plans" } },
  { id: "contract", category: "Switching", q: "Is there a contract or a credit check?", a: "No to both. Every plan is month to month and you can cancel any time. We never run a credit check.", keywords: ["contract", "credit", "cancel", "commitment"] },
  { id: "how-long", category: "Switching", q: "How long does switching take?", a: "With eSIM, most people are connected in about 15 minutes. A physical SIM card arrives by mail in 2–4 business days (sample).", keywords: ["how long", "time", "fast", "minutes", "days"] },
  { id: "transfer-pin", category: "Switching", q: "Where do I find my transfer PIN?", a: "Your current carrier gives you a number transfer PIN in their app or by phone. Ask for a \"port-out PIN\". You'll also need your account number from them.", keywords: ["pin", "port", "account number", "transfer pin"] },
  { id: "multi-line", category: "Plans & billing", q: "How do multi-line discounts work?", a: "With 3 or more lines on one account, every line gets $5 off. You can mix plans: each line can be on a different plan, and every line still counts toward the discount.", keywords: ["multi", "lines", "family", "discount", "mix"], link: { label: "Build your lines", href: "/plans" } },
  { id: "autopay", category: "Plans & billing", q: "What does autopay save?", a: "$2 off each line every month. You can turn autopay on or off per line in your account.", keywords: ["autopay", "auto pay", "save", "automatic"] },
  { id: "taxes", category: "Plans & billing", q: "Are taxes and fees included?", a: "Plan prices exclude taxes and fees. We show an estimate before you pay, and the total you see at checkout is what you're charged.", keywords: ["tax", "fees", "hidden", "total"] },
  { id: "over-data", category: "Plans & billing", q: "What happens if I use all my data?", a: "You're never charged overage. Data slows down until your next cycle, or you can add 1, 5 or 10 GB from your account.", keywords: ["data", "run out", "overage", "slow", "add-on", "more data"] },
  { id: "change-plan", category: "Plans & billing", q: "Can I change my plan later?", a: "Yes, any time, from your account. In this demo the change applies straight away.", keywords: ["change", "upgrade", "downgrade", "switch plan"], link: { label: "Go to my account", href: "/account" } },
  { id: "coverage", category: "Coverage & phones", q: "How do I check coverage at my address?", a: "Enter your ZIP code on the coverage page. You'll see the network (5G or LTE), outdoor and indoor strength, and typical speeds. Results in this demo are sample data.", keywords: ["coverage", "signal", "zip", "map", "network", "5g"], link: { label: "Check coverage", href: "/coverage" } },
  { id: "byod", category: "Coverage & phones", q: "Will my phone work?", a: "Most unlocked phones from the last few years work. Dial *#06# to see your IMEI and enter it on the Bring your phone page for an instant check.", keywords: ["phone", "work", "compatible", "imei", "byod", "bring"], link: { label: "Check my phone", href: "/bring-your-phone" } },
  { id: "unlock", category: "Coverage & phones", q: "My phone is locked. What now?", a: "Ask your current carrier to unlock it. Most carriers unlock a paid-off phone within two business days. Then check it again here.", keywords: ["locked", "unlock"] },
  { id: "esim", category: "eSIM & activation", q: "How does eSIM work?", a: "Choose eSIM at checkout. We show an activation code you scan in your phone's settings, and the line turns on in minutes. No SIM card, no waiting for the mail.", keywords: ["esim", "e-sim", "qr", "digital sim"], link: { label: "Activate a SIM", href: "/activate" } },
  { id: "activate", category: "eSIM & activation", q: "How do I activate a SIM card I bought in a store?", a: "Go to Activate, enter the SIM number (ICCID) printed on the card and your phone's IMEI, pick a plan, and choose a new number or bring yours.", keywords: ["activate", "sim card", "iccid", "store"], link: { label: "Activate", href: "/activate" } },
  { id: "refill", category: "Account & refills", q: "How do I refill without signing in?", a: "Open Refill, enter the phone number and an amount, and pay. No account or password needed.", keywords: ["refill", "pay", "top up", "topup", "payment", "bill"], link: { label: "Refill now", href: "/refill" } },
  { id: "lost-phone", category: "Account & refills", q: "I lost my phone. Can I pause the line?", a: "Yes. In your account, open the line and choose Suspend. Calls and data stop until you restore it.", keywords: ["lost", "stolen", "suspend", "pause"] },
  { id: "lifeline-what", category: "Lifeline", q: "What is Lifeline?", a: "Lifeline is a federal program that lowers the cost of phone service for eligible households. It can take up to $9.25 a month off your bill.", keywords: ["lifeline", "discount", "program", "federal", "low income"], link: { label: "Check eligibility", href: "/lifeline" } },
  { id: "lifeline-who", category: "Lifeline", q: "Who qualifies for Lifeline?", a: "Households that take part in SNAP, Medicaid, SSI, Federal Public Housing Assistance or the Veterans Pension, or whose income is at or below 135% of the federal poverty guidelines.", keywords: ["qualify", "eligible", "snap", "medicaid", "ssi", "income"], link: { label: "Check eligibility", href: "/lifeline" } },
];
