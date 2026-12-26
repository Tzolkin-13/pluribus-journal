import type { NextRequest } from "next/server";

type AttemptState = { failures: number; windowStartedAt: number; blockedUntil: number };
const attempts = new Map<string, AttemptState>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;
const MAX_KEYS = 10_000;

function clientKey(request: NextRequest) {
  // Vercel supplies x-real-ip at its trusted edge. Fall back to a shared bucket
  // rather than trusting arbitrary forwarded-for chains from the client.
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function prune(now: number) {
  for (const [key, value] of attempts) {
    if (value.blockedUntil <= now && now - value.windowStartedAt > WINDOW_MS) attempts.delete(key);
  }
  while (attempts.size > MAX_KEYS) {
    const oldest = attempts.keys().next().value;
    if (!oldest) break;
    attempts.delete(oldest);
  }
}

export function checkLoginRateLimit(request: NextRequest) {
  const now = Date.now();
  prune(now);
  const state = attempts.get(clientKey(request));
  if (!state || state.blockedUntil <= now) return { allowed: true, retryAfter: 0 };
  return { allowed: false, retryAfter: Math.max(1, Math.ceil((state.blockedUntil - now) / 1000)) };
}

export function recordFailedLogin(request: NextRequest) {
  const now = Date.now();
  prune(now);
  const key = clientKey(request);
  const current = attempts.get(key);
  const state = !current || now - current.windowStartedAt >= WINDOW_MS
    ? { failures: 0, windowStartedAt: now, blockedUntil: 0 }
    : current;
  state.failures += 1;
  if (state.failures >= MAX_FAILURES) state.blockedUntil = now + LOCK_MS;
  attempts.set(key, state);
  return { blocked: state.blockedUntil > now, retryAfter: Math.max(1, Math.ceil((state.blockedUntil - now) / 1000)) };
}

export function clearFailedLogins(request: NextRequest) {
  attempts.delete(clientKey(request));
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
