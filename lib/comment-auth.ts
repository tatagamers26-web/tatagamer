import crypto from "crypto";
import { hashToken } from "./comments";

const rateMap = new Map<string, { count: number; resetAt: number }>();
const MAX_RATE_IPS = 600;

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function checkRateLimit(
  bucket: string,
  ip: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const existing = rateMap.get(key);

  if (!existing || now >= existing.resetAt) {
    if (rateMap.size >= MAX_RATE_IPS) {
      for (const [k, v] of rateMap.entries()) {
        if (now >= v.resetAt) rateMap.delete(k);
      }
      if (rateMap.size >= MAX_RATE_IPS) {
        const oldest = rateMap.keys().next().value;
        if (oldest) rateMap.delete(oldest);
      }
    }
    rateMap.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }

  if (existing.count >= maxRequests) return true;
  existing.count += 1;
  return false;
}

export function resolveViewerHashes(request: Request): {
  authorHash: string | null;
  voterHash: string;
} {
  const rawToken = request.headers.get("x-tatagamer-token")?.trim();
  const ip = getClientIp(request);
  const authorHash =
    rawToken && rawToken.length >= 8 && rawToken.length <= 128
      ? hashToken(`author:${rawToken}`)
      : null;

  const voterHash = authorHash ?? hashToken(`ip:${ip}`);
  return { authorHash, voterHash };
}

export function isAdminAuthorized(request: Request): boolean {
  const secret = process.env.ADMIN_SECRET?.trim();
  if (!secret) return false;
  const provided = request.headers.get("x-admin-secret")?.trim();
  if (!provided) return false;

  const a = Buffer.from(secret);
  const b = Buffer.from(provided);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
