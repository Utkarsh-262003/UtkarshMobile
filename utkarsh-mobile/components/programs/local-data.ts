/**
 * Local data for the Programs & support pages.
 * Demo values that `TEST` (lib/data/test-values.ts) doesn't cover live here.
 * Everything is fictional sample data.
 */
import { TEST } from "@/lib/data/test-values";

export const LOCAL_TEST = {
  /** Lifeline applicant date of birth, ISO format for <input type="date">. */
  dob: "1986-04-12",
  /** Yearly household incomes either side of the sample 135% limit. */
  incomeUnder: "18000",
  incomeOver: "52000",
  agentApplicant: {
    business: "Riverside Phone & Repair",
    contact: TEST.agent.name,
    email: "jordan.lee@example.com",
    city: TEST.address.city,
  },
  saleCustomer: TEST.account.name,
  ticket: {
    topic: "Plans & billing",
    message: "I have two lines on my account. Can I turn on autopay for just one of them?",
  },
} as const;

export const US_STATES: { value: string; label: string }[] = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"], ["FL", "Florida"],
  ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"],
  ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"],
  ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"], ["MS", "Mississippi"],
  ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"], ["NH", "New Hampshire"],
  ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"], ["NC", "North Carolina"], ["ND", "North Dakota"],
  ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["PR", "Puerto Rico"],
  ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"],
  ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"], ["WV", "West Virginia"],
  ["WI", "Wisconsin"], ["WY", "Wyoming"],
].map(([value, label]) => ({ value, label }));

export function stateName(code: string): string {
  return US_STATES.find((s) => s.value === code)?.label ?? code;
}

/* ---------- Lifeline sample figures ---------- */

/** Sample figures for this demo (48 contiguous states). */
export const POVERTY_BASE = 15650;
export const POVERTY_PER_PERSON = 5500;
export const LIFELINE_FACTOR = 1.35;
export const LIFELINE_MAX_DISCOUNT = 9.25;

export function povertyGuideline(householdSize: number): number {
  return POVERTY_BASE + POVERTY_PER_PERSON * Math.max(0, householdSize - 1);
}

export function lifelineIncomeLimit(householdSize: number): number {
  return Math.round(povertyGuideline(householdSize) * LIFELINE_FACTOR * 100) / 100;
}

export const LIFELINE_PROGRAMS = [
  { id: "snap", label: "SNAP", detail: "Supplemental Nutrition Assistance Program, sometimes called food stamps" },
  { id: "medicaid", label: "Medicaid", detail: "Including Medicaid through your state's own program name" },
  { id: "ssi", label: "Supplemental Security Income (SSI)", detail: "Not the same as Social Security retirement benefits" },
  { id: "fpha", label: "Federal Public Housing Assistance", detail: "Including Section 8 housing vouchers" },
  { id: "vets", label: "Veterans Pension and Survivors Benefit", detail: "From the Department of Veterans Affairs" },
] as const;

export type LifelineProgramId = (typeof LIFELINE_PROGRAMS)[number]["id"];

export function programShortName(id: LifelineProgramId): string {
  return { snap: "SNAP", medicaid: "Medicaid", ssi: "SSI", fpha: "Federal Public Housing Assistance", vets: "Veterans Pension" }[id];
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
