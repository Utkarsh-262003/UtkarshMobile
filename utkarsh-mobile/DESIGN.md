# UtkarshMobile design system and build contract

Read this whole file before writing code. Pages built by different people must look like one site.

## 1. The idea

**Quiet luxury × transit wayfinding.** An editorial, calm page (bone paper, ink, hairline rules, a serif display face, wine numerals in the margin) that uses the language of a transit map for the product: every phone line is a coloured **route**, steps are **stations**, coverage results appear on a **departures board**.

- Plans *are* routes. Each plan has a route colour token, used for lines, dots and swatches (never for body text):
  `--route-local` (green) · `--route-metro` (sapphire) · `--route-express` (ochre) · `--route-first` (wine, "First Class").
- Wizards are journeys: use `<Journey>` (stations on a line) at the top of every multi-step flow.
- Pages read like documents: `<PageHeader>`, then `<Section numeral="I." …>` blocks separated by hairlines.
- The voice is plain English, calm, specific. No exclamation marks, no hype, no invented numbers, customers or testimonials.
- **Everything is sample data**: say so where prices, coverage or results appear (PageHeader shows a "Sample data" tag by default; add a short "sample" note next to results).

## 2. Stack rules (build-breakers, read carefully)

- Next.js **16.5** App Router, React 19, TypeScript, **plain CSS Modules**. No UI kits, no Tailwind, no new npm dependencies.
- Bundled docs for this exact Next version: `node_modules/next/dist/docs/`. Check them before using an API you are unsure about.
- **CSS Modules**: every selector must include a local class. A bare `h1 {}`, `button {}` or `[data-theme] …` selector in a `.module.css` file fails the build. Descendants are fine: `.list button {}`. Never theme with `:global([data-theme=dark])`; the tokens already switch.
- **Tokens only**: every colour, font and spacing value comes from `app/globals.css` variables (`var(--ink)`, `var(--s-4)`, `var(--font-display)`). No raw hex, no `font-family: "Something"`, no `padding: 17px`. Spacing is the 4px scale `--s-1 … --s-10`.
- **Client vs server**: `lib/store.ts`, `lib/actions.ts` and anything using hooks are client-only: import them only from files that start with `"use client"`. Data files (`lib/data/*`, `lib/pricing.ts`, `lib/routes.ts`, `lib/format.ts`) are plain modules usable anywhere.
- **Query params**: a page that reads `?zip=` etc. must read it in a client component using `useSearchParams()` **wrapped in `<Suspense>`** in `page.tsx`, or the production build fails. Pattern:

  ```tsx
  // app/coverage/page.tsx (server component)
  import { Suspense } from "react";
  export const metadata = { title: "Coverage" };
  export default function Page() {
    return <Suspense fallback={null}><CoverageView /></Suspense>;
  }
  ```

- **Dynamic routes**: `params` is a Promise. `export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; … }`. Add `generateStaticParams()` and call `notFound()` for unknown ids.
- Each `page.tsx` exports `metadata` with a `title` (the layout adds " · UtkarshMobile").
- **Hydration guard**: on the server and during hydration `useAppState()` returns the empty initial state. Anything that **redirects** or shows an **empty state** based on stored data (signed in? cart empty? agent signed in?) must wait for `useHydrated() === true`. Render a quiet placeholder (or nothing) until then. Never redirect before hydration.
- `useAppState()` returns the whole state object. Derive with plain code or `useMemo`. Never write a selector hook that returns a new array/object.
- No `transition: all`. Animate only `transform` and `opacity` (and colours). Every keyframe needs a `prefers-reduced-motion: reduce` fallback (there is also a global safety net).
- No horizontal scroll at 320px. Use `minmax(0, 1fr)` grid tracks, `min-width: 0` on flex/grid children, and let long text wrap. Clickable text must not wrap to two lines.

## 3. Tokens (app/globals.css)

| Group | Tokens |
|---|---|
| Surfaces | `--bg` (page), `--bg-2` (bands, panels), `--bg-3` (inputs, raised) |
| Ink | `--ink` (text), `--ink-2` (secondary text, AA), `--ink-3` (decorative only, not for text) |
| Rules | `--rule` (hairlines), `--rule-strong` / `--ink` for the top rule of a list |
| Accent | `--wine` (numerals, active marks, small emphasis; keep under ~5% of a screen) |
| Routes | `--route-local`, `--route-metro`, `--route-express`, `--route-first` |
| Sign | `--sign`, `--sign-2`, `--sign-rule`, `--sign-ink`, `--sign-dim`, `--sign-ok/warn/err` (dark board, both themes) |
| Status | `--ok`, `--warn`, `--err` + `--ok-bg`, `--warn-bg`, `--err-bg` |
| Type | `--font-display` (Cormorant Garamond: titles, prices, big numbers), `--font-ui` (Overpass: body, buttons, labels), `--font-mono` (Overpass Mono: data, codes, small caps labels) |
| Sizes | `--t-xs … --t-xl`, display `--d-sm`, `--d-md`, `--d-lg` |
| Misc | `--r-sm` (2px, buttons/inputs), `--r-md` (4px, panels), `--r-pill`, `--ease`, `--ease-out`, `--dur`, `--shadow-pop`, `--max`, `--gutter` |

Global helpers: `.wrap` (centred container), `.label` (mono small caps), `.mono`, `.tabular`, `.visually-hidden`.

Typography rules: page and section titles are serif (h1/h2 are serif by default), never italic. h3 defaults to the UI face; use the serif for h3 in editorial blocks (`font: 500 28px/1.1 var(--font-display)`). Prices and big numbers: serif with `font-variant-numeric: lining-nums tabular-nums`. Codes, IMEIs, ZIPs, reference numbers: mono.

Theme: `<html data-theme="light|dark">`, toggled in the header ("Evening"/"Daylight"). `?theme=dark` in any URL forces it (useful for screenshots).

## 4. Components (import from `@/components/ui/…`)

| Component | Use |
|---|---|
| `Button` | `variant="primary\|secondary\|quiet\|wine"`, `size="sm\|md\|lg"`, `icon`, `iconEnd`, `href` (renders a Link), `loading`, `fullWidth`. One primary per view. |
| `Icon` | `name` from the set in `Icon.tsx` (arrowRight, check, x, plus, minus, sim, signal, pin, card, lock, qr, …). Don't add another icon library. |
| `TextField`, `SelectField`, `TextArea` | Labelled fields with `hint`, `error`, `mono`, and `testValue={{ value, onUse, label? }}` which renders a "Use test value" link. |
| `TestValue` | Row of one-click demo values: `values=[{value,label}]`, `onUse`. |
| `Segmented` | Exclusive buttons (plan per line, amounts). `ChoiceList` for radio rows with title/detail/aside/dot. `Toggle` (switch), `Stepper` (number). |
| `PageHeader` | Top of every inner page: `station="Shop · Plans"`, `title`, `lede`, optional `aside`. Contains the only `<h1>`. |
| `Section` | Numbered document block: `numeral="I."`, `title`, `intro`, `aside`, `id`. Sections stack with hairlines. Use numerals for the main sections of a page (I., II., III.). |
| `Panel` | Hairline box (`tone="plain\|raised\|sign"`). **Never nest Panels or cards.** |
| `EmptyState` | Title + text + actions. Every state-dependent page needs one with a one-click way forward. |
| `Disclosure` | FAQ-style expandable row. |
| `DefinitionRows` | Receipt/summary rows with an optional total. |
| `Notice` | Inline message (`tone="neutral\|success\|warning\|error"`). No coloured side stripes. |
| `Badge` | Small status label (`tone`). `RouteDot` (`planId`, `shape="dot\|line\|ring"`). `Meter` (usage bar). |
| `Journey` | Wizard progress as stations: `steps=["Lines","Details","Payment","Done"]`, `current`, `color="--route-metro"`. |
| `LineBuilder` | The signature plan-per-line widget (route map + rows + total + "Add N lines to cart"). Props: `initialPlans`, `initialAutopay`. |
| `RouteMap` | Just the map drawing for a list of plan ids. |
| `DeparturesBoard` | Coverage lookup as a flap board. Props: `initialZip`, `onResult(r)`, `maxRows`, `showLink`. |
| `FlapText` | Split-flap text for any result value. |
| `PhoneArt` | Flat phone illustration: `phone`, `colorId`, `size`. Never draw fake phone screens or browser chrome. |
| `QrCode` | Sample eSIM code pattern: `value`, `size`. |
| `Dialog` | Modal for confirmations (`open`, `onClose`, `title`, `footer`). |
| `Tabs` | Accessible tabs. |
| `Reveal` | Optional fade-up on scroll for secondary content. |

Shell (already in the layout, do not re-add): sample bar, header, footer, `Assistant` (chat), `Toaster`. Open the assistant from any client component with `openAssistant("question")` from `@/components/shell/theme`.

## 5. Patterns

**Inner page template**
```tsx
<PageHeader station="Get connected · Coverage" title="Know your signal before you switch." lede="…" />
<Section numeral="I." id="check" title="…" intro="…">…</Section>
<Section numeral="II." id="…" title="…">…</Section>
```
Pages may also use a split layout inside a section (main 7fr / aside 5fr) for wizards with a sticky summary.

**Wizards** (checkout, activation, Lifeline, refill): `Journey` on top; one step visible at a time; **Back** (quiet) and **Continue** (primary) at the bottom of each step; validate on Continue with field-level `error`; every field that could block has a `testValue`; the last step is a receipt with a reference number, a `DefinitionRows` summary and next actions. Keep the step in component state; data persists via actions on submit.

**Results** (coverage, IMEI, lookups): result area has `aria-live="polite"`; show a clear verdict line in the serif, a sentence of detail, a "Sample result" note, and the next action.

**Lists** start with a 1px `--ink` top rule and use `--rule` hairlines between rows (see the home page carte and index). Prefer rows to cards.

**Empty states** always offer the next step: e.g. account not signed in → "Use the test account" button + "Sign in"; empty cart → "Build your lines" + "Shop phones".

**States**: every interactive element has default, hover, `:focus-visible` (global outline), `:active` (1px press), and disabled.

## 6. State and actions (`lib/actions.ts`, client only)

Read state with `const state = useAppState()` and `const hydrated = useHydrated()` from `@/lib/store`. Toasts: `toast(text, tone)` from `@/lib/store` (actions already toast).

| Action | What it does |
|---|---|
| `addLine(planId, { sim?, phone?, byodImei?, port? })` | Adds a cart line (max 5). Returns id or null. |
| `setCartPlans(planIds, autopay?)` | Replaces cart plans from a line builder. |
| `updateLine(id, patch)`, `removeLine(id)`, `setCartAutopay(b)`, `clearCart()` | Cart edits. |
| `checkCard({ number, exp, cvc })` | Sample card check. `4242 4242 4242 4242` passes; `4000 0000 0000 0002` is declined; returns `{ok,label}` or `{ok:false, field, message}`. |
| `placeOrder({ name, email, shipping, card })` | Charges, creates account lines (eSIM → `active`, SIM card → `pending-activation`, port-in → `porting`), an order and a payment; signs the customer in if needed; clears the cart. Returns `{ok, order}`. |
| `signInDemo()` | Signs in as the test account and seeds 2 lines + payments if empty. |
| `signIn(email, password, name?)`, `signOut()` | Demo auth (any email, 4+ char password). |
| `changePlan(lineId, planId)`, `setLineAutopay(lineId, b)`, `renameLine`, `setLineStatus(lineId, "suspended"\|"active")`, `buyDataAddOn(lineId, gb, price)` (`DATA_ADD_ONS`), `completeLineSetup(lineId)` | Account management. |
| `refill({ number, amount, card })` | Pays for any 10-digit number; if it's on the account the cycle renews. Returns `{ok, payment}`. |
| `activateSim({ sim, iccid?, imei, planId, port, zip, contact?, pendingLineId? })`, `validIccid(v)` | Activates a SIM/eSIM: creates (or activates a pending) account line. |
| `submitLifeline(input)`, `findLifeline(ref)`, `advanceLifeline(ref)` | Lifeline apply/track. The test ref `LL-4821-73` always resolves. `advanceLifeline` is the "simulate next step" demo control. |
| `applyAgent(input)`, `agentSignIn(id, pin)`, `agentSignOut()`, `recordAgentSale({customer, planId, lines})` | Agents. Test agent `AG-2048` / PIN `2468`. |
| `submitTicket({ topic, name, email, message })` | Support contact form. |
| `newNumber(zip)`, `resetDemo()` | Helpers. |

Data and helpers: `PLANS`, `getPlan`, `EVERY_PLAN`, `dataLabel` (`lib/data/plans`); `PHONES`, `getPhone` (`lib/data/phones`); `checkCoverage`, `STRENGTH_LABEL`, `METROS` (`lib/data/coverage`); `checkImei` (`lib/data/devices`); `STORES`, `SERVICE_LABEL`, `milesBetween` (`lib/data/stores`); `FAQS`, `FAQ_CATEGORIES` (`lib/data/faq`); `quote`, `cartTotals`, `perLinePrice`, `money`, constants (`lib/pricing`); `formatDate`, `daysUntil`, `addDays`, `firstName` (`lib/format`); `TEST`, `luhnValid`, `formatPhone`, `onlyDigits` (`lib/data/test-values`); `ROUTES`, `SITE_LINES` (`lib/routes`).

**All demo values live in `TEST` (`lib/data/test-values.ts`).** Every input that could block a flow gets a "Use test value" from there.

## 7. Routes and ownership

Link only with these paths and params (they are also in `lib/routes.ts`). Each group owns its folders exclusively.

| Group | Routes | Folders it may create/edit |
|---|---|---|
| Home (done) | `/` | `app/page.*`, `components/home/` |
| Shop | `/plans`, `/phones`, `/phones/[id]`, `/cart`, `/checkout` | `app/plans`, `app/phones`, `app/cart`, `app/checkout`, `components/shop/` |
| Get connected | `/coverage?zip=`, `/bring-your-phone?imei=`, `/activate` | `app/coverage`, `app/bring-your-phone`, `app/activate`, `components/connect/` |
| Account & pay | `/sign-in?next=`, `/account`, `/refill?number=` | `app/sign-in`, `app/account`, `app/refill`, `components/account/` |
| Programs & support | `/lifeline` (+ `?track=REF`, `#track`), `/agents`, `/agents/portal`, `/help` (+ `#contact`), `/stores?zip=` | `app/lifeline`, `app/agents`, `app/help`, `app/stores`, `components/programs/` |

Shared files (`lib/*`, `components/ui/*`, `components/shell/*`, `app/layout.tsx`, `app/globals.css`, `DESIGN.md`) are **read-only** for page groups. If something shared is missing, build it locally inside your own folder and report it.

Cross-group handoffs:
- Plans / phone pages → `addLine` / `setCartPlans` → `/cart` → `/checkout` → `placeOrder` → receipt links to `/account` and `/activate`.
- Bring your phone → result offers "Use this phone on a plan" → `addLine(plan, { byodImei })` → `/cart`.
- Activate → `activateSim` → links to `/account`.
- Account reads `lines`, `orders`, `payments`, `activations`; "Refill" links to `/refill?number=…`.
- Sign-in honours `?next=` (only relative paths starting with `/`).

## 8. Checking your work

- One shared dev server runs at **http://localhost:3000**. Do not start another server and do not run `next build`.
- Type-check: `npx tsc --noEmit -p .` from `utkarsh-mobile/` (fix errors in your own files only; other groups may be mid-edit).
- Screenshots: `node /tmp/claude-0/s/518437681116/scratchpad/scripts/page.js <url> <out.png> <width> <height> <light|dark> [full|no] '[actions json]'` (Playwright is preinstalled). Actions: `{"click":"selector"}`, `{"fill":["selector","value"]}`, `{"wait":ms}`, `{"scroll":"selector"}`. The dev server needs ~1–2 s to hydrate; add `{"wait":1500}` before the first click.
- Check 1440 and 320 widths, light and dark; no console errors; `scrollW` must equal the width.
