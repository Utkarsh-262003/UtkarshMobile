/** Accepts only same-site relative paths for ?next= ("/account", not "//evil.test" or "https://…"). */
export function safeNext(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\") || /[\u0000-\u001f]/.test(v)) return null;
  return v;
}
