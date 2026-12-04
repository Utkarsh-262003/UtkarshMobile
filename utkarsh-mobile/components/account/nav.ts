/**
 * Accepts only same-site relative paths for ?next= ("/account", not "//evil.test" or "https://…").
 * A next that points back at /sign-in is ignored so a sign-in never loops to itself.
 */
export function safeNext(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\") || /[\u0000-\u001f]/.test(v)) return null;
  if (v === "/sign-in" || v.startsWith("/sign-in?") || v.startsWith("/sign-in/") || v.startsWith("/sign-in#")) return null;
  return v;
}
