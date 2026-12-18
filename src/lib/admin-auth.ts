// Admin allowlist. ADMIN_EMAILS env (comma-separated) overrides the fallback.
// Fallback = Rajesh's known emails so he is not locked out before setting env.
const FALLBACK = ["rajesh.bsws.dev@gmail.com", "rajeshbiswas.bu.cse11@gmail.com"];
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  const allowed = list.length ? list : FALLBACK;
  return allowed.includes(email.toLowerCase());
}
