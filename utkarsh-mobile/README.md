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
5. Click **Deploy**. Vercel builds the repository's default branch for production, which is currently `claude/nifty-volta-mctknp`, the branch with the app. If you later make `main` the default, merge into it, or set **Project → Settings → Git → Production Branch**. Later pushes redeploy automatically, and pushes to other branches get preview URLs.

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

**Reset demo** (top bar or mobile menu) clears all saved data. Each email keeps its own lines and history, so signing in as someone new starts an empty account. Add `?theme=dark` or `?theme=light` to any URL to force a theme.

## Two-minute demo script

| Time | Do this | Say this |
|---|---|---|
| 0:00 | Open the home page. In the network map, change Line 2's plan, then **Add a line**. | "Every phone line gets its own route. The plan per line, the multi-line discount and the total update live, before checkout." |
| 0:15 | Click **Evening** in the header, then back. | "Light and dark themes. The animations respect reduced-motion settings." |
| 0:20 | Scroll to **II**, click the test ZIPs `78701`, then `99950`. | "Coverage reads like a departures board: network, indoor strength and status, per ZIP." |
| 0:30 | Under it, click **iPhone** in *Will my phone work?* | "Bring-your-own-phone check by IMEI, with plain-English answers for locked or older phones." |
| 0:40 | Back at the top, click **Add 3 lines to cart**. In the cart, switch one line to *SIM card* and turn on *Keep my current number* (click **fill all four** test values). | "Each line can keep its number, choose eSIM or a SIM card, or come with a new phone." |
| 0:55 | **Continue to checkout**: click the test values on each step (name, email, test address), pick the **4242 · approved** test card, tick the terms, **Place order**. | "Checkout validates like the real thing. Here's the receipt, the new numbers and an eSIM code." Optionally pick the **declined** card first to show the error. |
| 1:15 | **Go to my account**. On a line: **Change plan**, **Add data** (5 GB), **Show eSIM code**; under Payments open a **Receipt**. | "Self-service account: usage, plan changes, add-ons, autopay, receipts." |
| 1:30 | **Refill** in the top bar: click the test number, **Continue**, keep the suggested amount, pick **4242 (approved)**, pay. | "Refill works without signing in." |
| 1:40 | Click the round chat button (bottom right) and ask *Check coverage for 59330*. | "An assistant that answers common questions and understands ZIP codes and IMEIs." |
| 1:50 | Open `/lifeline?track=LL-4821-73` (or **Lifeline → Track an application**) and click **Simulate next step (demo)**. Then **Agents → Agent portal → Use the test agent → Record a sale**. | "Programs and the agent channel are part of the same system." |
| 2:00 | **Reset demo** (top bar) → **Reset everything**. | "And it all resets for the next demo." |

## How it's built

- **Next.js 16 (App Router) + TypeScript + plain CSS Modules.** No UI kit, no CSS framework, no runtime dependencies beyond Next and React.
- `app/globals.css`: design tokens (colour, type, spacing, motion) for both themes.
- `components/ui/`: the kit (buttons, fields with test values, segmented controls, the route-map line builder, the departures board, the journey stepper, dialogs, meters, and more).
- `components/shell/`: header, footer, theme toggle, chat assistant, toasts.
- `lib/store.ts`: a tiny `useSyncExternalStore` store persisted to `localStorage`, with a hydration guard. `lib/actions.ts` holds every state change (cart, checkout, account, refill, activation, Lifeline, agents, support).
- `lib/assistant.ts`: a rule-based assistant that runs in the browser, matches the FAQ and recognises ZIP codes and IMEIs.
- `DESIGN.md`: the design system and the contract the page groups were built against.

## What was tested

A fresh clone builds with `npm ci && next build`, the same as Vercel. The tests ran against the production build (`next build && next start`) in Chromium via Playwright:

- **Every route** at 1440px and 320px, light and dark, both signed out and signed in with a full cart: no console or hydration errors, no horizontal scrolling, one `<h1>` per page, and every button, link and field has an accessible name.
- **End-to-end flows**, run twice (at 1440px light, and at 320px dark with reduced motion) and checked against the saved state rather than just the screen:
  - home line builder → cart → checkout (declined card, then the approved one) → receipt → account
  - signed-out refill
  - eSIM activation
  - Lifeline tracking to "approved"
  - recording an agent sale
  - separate data per account, then reset
  - an assistant answer for a ZIP code
  - mobile menu navigation and `?zip=` / `?imei=` deep links

All data is fictional. Phone numbers use the 555-01xx range, and nothing is charged or sent anywhere.
