import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

const COOKIE_NAME = "pluribus_editor_session";
const SESSION_SECONDS = 60 * 60 * 2;

function secret() {
  const value = process.env.JOURNAL_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("JOURNAL_SESSION_SECRET must be at least 32 characters.");
  return value;
}

function signature(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function configuredPassword() {
  const configured = process.env.JOURNAL_ADMIN_PASSWORD;
  if (!configured || configured.length < 16) throw new Error("JOURNAL_ADMIN_PASSWORD must be at least 16 characters.");
  return configured;
}

function authVersion() {
  return createHmac("sha256", secret()).update(configuredPassword()).digest("hex");
}

export function verifyAdminPassword(candidate: string) {
  return safeEqual(candidate, configuredPassword());
}

export function createAdminSession() {
  const payload = Buffer.from(JSON.stringify({
    role: "editor",
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
    authVersion: authVersion(),
  })).toString("base64url");
  return { value: payload + "." + signature(payload), maxAge: SESSION_SECONDS, name: COOKIE_NAME };
}

export function isAdminRequest(request: NextRequest) {
  const value = request.cookies.get(COOKIE_NAME)?.value;
  if (!value) return false;
  const [payload, suppliedSignature, extra] = value.split(".");
  if (!payload || !suppliedSignature || extra) return false;
  try {
    if (!safeEqual(signature(payload), suppliedSignature)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      role?: string; exp?: number; authVersion?: string;
    };
    return data.role === "editor"
      && typeof data.exp === "number"
      && data.exp > Math.floor(Date.now() / 1000)
      && typeof data.authVersion === "string"
      && safeEqual(authVersion(), data.authVersion);
  } catch {
    return false;
  }
}

export function clearAdminCookieOptions() {
  return { name: COOKIE_NAME, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/", maxAge: 0 };
}
