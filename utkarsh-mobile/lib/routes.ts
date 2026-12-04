/**
 * Every route in the site, with the query parameters other pages may link with.
 * This is the contract between page groups: link with these paths only.
 */
export const ROUTES = {
  home: "/",
  // Shop
  plans: "/plans",
  phones: "/phones",
  phone: (id: string) => `/phones/${id}`,
  cart: "/cart",
  checkout: "/checkout",
  // Get connected
  coverage: (zip?: string) => (zip ? `/coverage?zip=${zip}` : "/coverage"),
  byod: (imei?: string) => (imei ? `/bring-your-phone?imei=${imei}` : "/bring-your-phone"),
  activate: "/activate",
  // Account & pay
  signIn: (next?: string) => (next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"),
  account: "/account",
  refill: (number?: string) => (number ? `/refill?number=${encodeURIComponent(number)}` : "/refill"),
  // Programs & support
  lifeline: "/lifeline",
  lifelineTrack: (ref?: string) => (ref ? `/lifeline?track=${encodeURIComponent(ref)}` : "/lifeline#track"),
  agents: "/agents",
  agentPortal: "/agents/portal",
  help: "/help",
  contact: "/help#contact",
  stores: (zip?: string) => (zip ? `/stores?zip=${zip}` : "/stores"),
} as const;

export const MAIN_NAV = [
  { href: "/plans", label: "Plans" },
  { href: "/phones", label: "Phones" },
  { href: "/bring-your-phone", label: "Bring your phone" },
  { href: "/coverage", label: "Coverage" },
  { href: "/lifeline", label: "Lifeline" },
  { href: "/help", label: "Help" },
] as const;

export const UTILITY_NAV = [
  { href: "/refill", label: "Refill" },
  { href: "/activate", label: "Activate" },
  { href: "/stores", label: "Stores" },
  { href: "/agents", label: "Agents" },
] as const;

/** Site map grouped as "lines", used by the footer and the mobile menu. */
export const SITE_LINES = [
  { name: "Shop", color: "--route-metro", links: [{ href: "/plans", label: "Plans" }, { href: "/phones", label: "Phones" }, { href: "/bring-your-phone", label: "Bring your phone" }, { href: "/cart", label: "Cart" }] },
  { name: "Get connected", color: "--route-local", links: [{ href: "/coverage", label: "Coverage" }, { href: "/activate", label: "Activate a SIM" }, { href: "/refill", label: "Refill & pay" }] },
  { name: "Your account", color: "--route-express", links: [{ href: "/sign-in", label: "Sign in" }, { href: "/account", label: "My account" }] },
  { name: "Programs", color: "--route-first", links: [{ href: "/lifeline", label: "Lifeline" }, { href: "/stores", label: "Store locator" }, { href: "/agents", label: "Become an agent" }, { href: "/agents/portal", label: "Agent portal" }] },
  { name: "Help", color: "--ink", links: [{ href: "/help", label: "Help centre & FAQ" }, { href: "/help#contact", label: "Contact us" }] },
] as const;
