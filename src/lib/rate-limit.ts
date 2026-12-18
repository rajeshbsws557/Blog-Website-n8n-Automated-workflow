// Basic in-memory per-IP rate limiter (per serverless instance).
const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimited(req: Request, key: string, limit: number, windowMs = 60_000): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const id = `${key}:${ip}`;
  const now = Date.now();
  const e = buckets.get(id);
  if (!e || now > e.resetAt) { buckets.set(id, { count: 1, resetAt: now + windowMs }); return false; }
  e.count++;
  return e.count > limit;
}
export function payloadTooLarge(req: Request, maxBytes: number): boolean {
  const len = Number(req.headers.get("content-length") || 0);
  return len > maxBytes;
}
