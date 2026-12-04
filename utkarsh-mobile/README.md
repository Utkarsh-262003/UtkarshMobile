# UtkarshMobile: prepaid wireless demo

A frontend-only demo site for **UtkarshMobile**, a prepaid 5G carrier. Every flow works in the browser: plans, cart and checkout, coverage, phone compatibility, SIM/eSIM activation, refills, an account dashboard, Lifeline, an agent portal, a store locator, a help centre and a chat assistant. There is no backend. State is kept in `localStorage`, and every price, plan, coverage result and account is **sample data**.

**Design direction:** quiet luxury × transit wayfinding. Editorial serif type on bone paper with hairline rules, and the product told as a transit map. Each phone line is a coloured route, steps are stations, and coverage results appear on a split-flap departures board. Light ("Daylight") and dark ("Evening") themes, with reduced-motion fallbacks for every animation.

## Run it locally

Requires Node.js 20.9 or newer.

```bash
cd utkarsh-mobile
npm install
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build && npm start
```

## Deploy on Vercel

The app lives in the `utkarsh-mobile/` folder of this repository, so Vercel must build from that folder.

1. Push this repository to GitHub (already done if you are reading this there).
2. In Vercel: **Add New… → Project → Import** the `UtkarshMobile` repository.
3. In **Configure Project**, set **Root Directory** to `utkarsh-mobile` (click *Edit* next to Root Directory and pick the folder).
4. Leave the defaults. Vercel detects **Next.js**, runs `npm install` with the committed `package-lock.json`, then `next build`. No environment variables are needed.
5. Click **Deploy**. Later pushes to the same branch redeploy automatically. Pushes to other branches get preview URLs.

Using the CLI instead: `npm i -g vercel`, then run `vercel` from inside `utkarsh-mobile/` and answer the prompts. Or run `vercel --cwd utkarsh-mobile` from the repo root.

## Demo values (nothing ever gets stuck)

Every field that could block a flow has a **"Use test value"** link. The values live in `lib/data/test-values.ts`:

| What | Value |
|---|---|
| Test account | `avery@example.com` / `demo1234`, or the **Use the test account** button |
| Card that works | `4242 4242 4242 4242`, `12/30`, `123` |
| Card that is declined | `4000 0000 0000 0002` |
| ZIP codes | `78701` strong 5G Ultra · `59330` LTE, partial indoors · `99950` limited |
| IMEIs | iPhone `356938035643809` · older 4G phone `013263008372616` · locked phone `352099001761481` |
| SIM card number (ICCID) | `8901260123456789011` |
| Lifeline reference | `LL-4821-73` |
| Agent portal | `AG-2048`, PIN `2468` |

**Reset demo** (top bar or mobile menu) clears all saved data. Add `?theme=dark` or `?theme=light` to any URL to force a theme.

## Two-minute demo script

| Time | Do this | Say this |
|---|---|---|
| 0:00 | Open the home page. In the network map, change Line 2's plan, then **Add a line**. | "Every phone line gets its own route. The plan per line, the multi-line discount and the total update live, before checkout." |
| 0:15 | Click **Evening** in the header, then back. | "Light and dark themes. The animations respect reduced-motion settings." |
| 0:20 | Scroll to **II**, click the test ZIPs `78701`, then `99950`. | "Coverage reads like a departures board: network, indoor strength and status, per ZIP." |
| 0:30 | Under it, click **iPhone** in *Will my phone work?* | "Bring-your-own-phone check by IMEI, with plain-English answers for locked or older phones." |
| 0:40 | Back at the top, click **Add 3 lines to cart**. In the cart, switch one line to a SIM card and turn on *Keep my number* (use the test values). | "Each line can keep its number, choose eSIM or a SIM card, or come with a new phone." |
| 0:55 | **Checkout**: use the test values on each step, then use the test card and **Place order**. | "Checkout validates like the real thing. Here's the receipt, the new numbers and an eSIM code." Optionally show the declined card first. |
| 1:15 | **Go to my account**. Change a plan, add 5 GB, open an eSIM code, open a receipt. | "Self-service account: usage, plan changes, add-ons, autopay, receipts." |
| 1:30 | **Refill** in the top bar: use the test number, pick an amount, pay with the test card. | "Refill works without signing in." |
| 1:40 | Open the chat button and ask *Check coverage for 59330*. | "An assistant that answers common questions and understands ZIP codes and IMEIs." |
| 1:50 | **Lifeline → Track** with `LL-4821-73`, click *Simulate next step*. Then **Agents → Agent portal** with the test agent and record a sale. | "Programs and the agent channel are part of the same system." |
| 2:00 | **Reset demo**. | "And it all resets for the next demo." |

## How it's built

- **Next.js 16 (App Router) + TypeScript + plain CSS Modules.** No UI kit, no CSS framework, no runtime dependencies beyond Next and React.
- `app/globals.css`: design tokens (colour, type, spacing, motion) for both themes.
- `components/ui/`: the kit (buttons, fields with test values, segmented controls, the route-map line builder, the departures board, the journey stepper, dialogs, meters, and more).
- `components/shell/`: header, footer, theme toggle, chat assistant, toasts.
- `lib/store.ts`: a tiny `useSyncExternalStore` store persisted to `localStorage`, with a hydration guard. `lib/actions.ts` holds every state change (cart, checkout, account, refill, activation, Lifeline, agents, support).
- `lib/assistant.ts`: a rule-based assistant that runs in the browser, matches the FAQ and recognises ZIP codes and IMEIs.
- `DESIGN.md`: the design system and the contract the page groups were built against.

All data is fictional. Phone numbers use the 555-01xx range, and nothing is charged or sent anywhere.
