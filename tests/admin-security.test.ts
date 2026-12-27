import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { createAdminSession, isAdminRequest } from "../lib/admin-auth";
import { checkLoginRateLimit, rejectCrossOrigin } from "../lib/admin-security";

function requestWithCookie(value: string) {
  return {
    cookies: { get: (name: string) => name === "pluribus_editor_session" ? { value } : undefined },
  } as unknown as NextRequest;
}

test("admin session accepts a valid signed cookie", () => {
  process.env.JOURNAL_SESSION_SECRET = "test-session-secret-that-is-long-enough-123";
  process.env.JOURNAL_ADMIN_PASSWORD = "test-admin-password-long";
  const session = createAdminSession();
  assert.equal(isAdminRequest(requestWithCookie(session.value)), true);
});

test("admin session is invalidated after the configured password changes", () => {
  process.env.JOURNAL_SESSION_SECRET = "test-session-secret-that-is-long-enough-123";
  process.env.JOURNAL_ADMIN_PASSWORD = "first-test-admin-password";
  const session = createAdminSession();
  process.env.JOURNAL_ADMIN_PASSWORD = "second-test-admin-password";
  assert.equal(isAdminRequest(requestWithCookie(session.value)), false);
});

test("admin session rejects a tampered cookie", () => {
  process.env.JOURNAL_SESSION_SECRET = "test-session-secret-that-is-long-enough-123";
  process.env.JOURNAL_ADMIN_PASSWORD = "test-admin-password-long";
  const session = createAdminSession();
  assert.equal(isAdminRequest(requestWithCookie(session.value + "tampered")), false);
});

test("same-origin requests pass and cross-origin or missing-Origin requests fail", () => {
  const sameOrigin = new NextRequest("https://journal.example/api/admin/login", {
    method: "POST", headers: { origin: "https://journal.example" },
  });
  const crossOrigin = new NextRequest("https://journal.example/api/admin/login", {
    method: "POST", headers: { origin: "https://attacker.example" },
  });
  const missingOrigin = new NextRequest("https://journal.example/api/admin/login", { method: "POST" });
  assert.equal(rejectCrossOrigin(sameOrigin), false);
  assert.equal(rejectCrossOrigin(crossOrigin), true);
  assert.equal(rejectCrossOrigin(missingOrigin), true);
});

test("distributed rate limit fails closed without a trusted edge IP", async () => {
  const request = new NextRequest("https://journal.example/api/admin/login", {
    method: "POST", headers: { origin: "https://journal.example" },
  });
  await assert.rejects(() => checkLoginRateLimit(request), /Trusted client IP is unavailable/);
});

test("distributed rate limit fails closed when Redis credentials are missing", async () => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  const request = new NextRequest("https://journal.example/api/admin/login", {
    method: "POST", headers: { origin: "https://journal.example", "x-real-ip": "203.0.113.10" },
  });
  await assert.rejects(() => checkLoginRateLimit(request), /not configured/);
});
