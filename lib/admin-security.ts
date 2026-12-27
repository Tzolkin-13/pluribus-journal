import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { NextRequest } from "next/server";

const LOGIN_LIMIT = 5;
const LOGIN_WINDOW = "15 m";

let loginLimiter: Ratelimit | undefined;

function getLoginLimiter() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error("Distributed login rate limiting is not configured.");
  }

  if (!loginLimiter) {
    loginLimiter = new Ratelimit({
      redis: new Redis({ url, token, enableTelemetry: false }),
      limiter: Ratelimit.slidingWindow(LOGIN_LIMIT, LOGIN_WINDOW),
      analytics: false,
      ephemeralCache: false,
      enableTelemetry: false,
      prefix: "pluribus-journal:admin-login:v1",
    });
  }

  return loginLimiter;
}

export async function checkLoginRateLimit(request: NextRequest) {
  // Vercel's trusted edge provides x-real-ip. Do not accept client-controlled
  // x-forwarded-for chains as an identity source.
  const ip = request.headers.get("x-real-ip")?.trim();
  if (!ip) {
    throw new Error("Trusted client IP is unavailable.");
  }

  // Hash the IP before using it as a Redis identifier to avoid storing raw IPs.
  const identifier = createHash("sha256").update(ip).digest("hex");
  const result = await getLoginLimiter().limit(identifier);

  return {
    allowed: result.success,
    retryAfter: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
  };
}

export function hasTrustedSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

export function rejectCrossOrigin(request: NextRequest) {
  return !hasTrustedSameOrigin(request);
}
