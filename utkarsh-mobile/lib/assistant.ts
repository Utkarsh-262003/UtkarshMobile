/*
 * Rule-based assistant. Runs entirely in the browser, no AI service.
 * Recognises ZIP codes and IMEIs inline, routes common intents, and falls back to FAQ matching.
 */
import { FAQS } from "./data/faq";
import { PLANS, dataLabel } from "./data/plans";
import { checkCoverage, STRENGTH_LABEL } from "./data/coverage";
import { checkImei } from "./data/devices";
import { MULTI_LINE_DISCOUNT, AUTOPAY_DISCOUNT } from "./pricing";

export interface AssistantReply {
  text: string;
  links?: { label: string; href: string }[];
}

export const SUGGESTED_QUESTIONS = [
  "Which plan is cheapest?",
  "Can I keep my number?",
  "Check coverage for 78701",
  "How does eSIM work?",
  "How do I refill?",
  "Do you offer Lifeline?",
];

export const GREETING: AssistantReply = {
  text: "Hello. I'm the UtkarshMobile assistant, an automated helper that knows plans, coverage, phones, refills and activation. Ask a question, or paste a ZIP code or IMEI.",
};

type Rule = { test: RegExp; reply: () => AssistantReply };

const RULES: Rule[] = [
  {
    test: /\b(human|person|agent|representative|someone real|call you|phone number for support)\b/i,
    reply: () => ({ text: "I'm automated. For anything about a specific bill or a problem I can't solve, send our team a message and you'll get a reference number.", links: [{ label: "Contact support", href: "/help#contact" }] }),
  },
  {
    test: /\b(cheap|cheapest|lowest|budget|least expensive)\b/i,
    reply: () => ({ text: `Local is the lowest at $${PLANS[0].price} a line with ${dataLabel(PLANS[0])} of high-speed data. With 3+ lines it's $${MULTI_LINE_DISCOUNT} less per line, and autopay takes off another $${AUTOPAY_DISCOUNT}. (Sample prices.)`, links: [{ label: "See all plans", href: "/plans" }] }),
  },
  {
    test: /\bunlimited\b/i,
    reply: () => ({ text: "First Class is our unlimited plan: priority data to 60 GB, 30 GB hotspot, and calls, texts and roaming in Mexico and Canada. $50 a line (sample).", links: [{ label: "Compare plans", href: "/plans" }] }),
  },
  {
    test: /\b(plans?|price|prices|cost|how much)\b/i,
    reply: () => ({ text: "Four plans, all with unlimited talk and text: " + PLANS.map((p) => `${p.name} $${p.price} (${dataLabel(p)})`).join(", ") + ". You can mix plans per line. (Sample prices.)", links: [{ label: "Build your lines", href: "/plans" }] }),
  },
  {
    test: /\b(store|stores|near me|location|retailer|shop near)\b/i,
    reply: () => ({ text: "Find a store or authorized retailer by ZIP or city. You can filter for stores that sell phones or do refills.", links: [{ label: "Store locator", href: "/stores" }] }),
  },
  {
    test: /\b(agent|dealer|sell your|retail partner|commission)\b/i,
    reply: () => ({ text: "Retailers can apply to become an UtkarshMobile agent, and existing agents sign in to the agent portal.", links: [{ label: "Become an agent", href: "/agents" }, { label: "Agent portal", href: "/agents/portal" }] }),
  },
  {
    test: /\b(sign ?in|log ?in|password|my account)\b/i,
    reply: () => ({ text: "Sign in to see usage, change plans, turn on autopay and download receipts. In this demo you can use the test account.", links: [{ label: "Sign in", href: "/sign-in" }] }),
  },
];

function scoreFaq(q: string): { score: number; idx: number } {
  const words = q.toLowerCase();
  let best = { score: 0, idx: -1 };
  FAQS.forEach((f, idx) => {
    let score = 0;
    for (const k of f.keywords) if (words.includes(k)) score += k.length > 5 ? 2 : 1;
    if (score > best.score) best = { score, idx };
  });
  return best;
}

export function answer(question: string): AssistantReply {
  const q = question.trim();
  if (!q) return GREETING;

  const imei = q.replace(/[\s-]/g, "").match(/\b\d{15}\b/);
  if (imei) {
    const r = checkImei(imei[0]);
    if (!r.ok) return { text: r.message, links: [{ label: "Bring your phone", href: "/bring-your-phone" }] };
    return { text: `${r.result.headline}. ${r.result.detail} (Sample result.)`, links: [{ label: "See full result", href: `/bring-your-phone?imei=${r.result.imei}` }] };
  }

  const zip = q.match(/\b\d{5}\b/);
  if (zip) {
    const c = checkCoverage(zip[0]);
    if (c) {
      return {
        text: `${c.city}, ${c.state} (${c.zip}): ${c.network}. Outdoor ${STRENGTH_LABEL[c.outdoor].toLowerCase()}, indoor ${STRENGTH_LABEL[c.indoor].toLowerCase()}. ${c.note} (Sample estimate.)`,
        links: [{ label: "Open coverage", href: `/coverage?zip=${c.zip}` }],
      };
    }
  }

  for (const rule of RULES) if (rule.test.test(q)) return rule.reply();

  const best = scoreFaq(q);
  if (best.idx >= 0) {
    const f = FAQS[best.idx];
    return { text: f.a, links: f.link ? [f.link] : undefined };
  }

  return {
    text: "I'm not sure about that one. I can help with plans, coverage, phones, eSIM, refills, Lifeline and stores. Or send our team a message.",
    links: [{ label: "Help centre", href: "/help" }, { label: "Contact support", href: "/help#contact" }],
  };
}
