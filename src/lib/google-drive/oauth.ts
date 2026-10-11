import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const googleDriveStateCookie = "google-drive-oauth-state";
export const googleDriveTokenCookie = "google-drive-access-token";
const scope = "https://www.googleapis.com/auth/drive.metadata.readonly";

function config() {
  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) throw new Error("Google Drive OAuth is not configured.");
  const origin = process.env.APP_ORIGIN?.trim() || "http://localhost:3000";
  const callback = new URL("/api/google-drive/callback", origin);
  if (!["http:", "https:"].includes(callback.protocol)) throw new Error("Google Drive OAuth origin is invalid.");
  return { clientId, clientSecret, callback: callback.href };
}

export function googleDriveCallbackOrigin() {
  return new URL(config().callback).origin;
}

function stateKey() {
  return process.env.GOOGLE_DRIVE_OAUTH_STATE_SECRET?.trim() || process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim() || "";
}

export function createOAuthState(): string {
  const nonce = randomBytes(32).toString("base64url");
  const secret = stateKey();
  if (!secret) throw new Error("Google Drive OAuth state secret is not configured.");
  const signature = createHmac("sha256", secret).update(nonce).digest("base64url");
  return `${nonce}.${signature}`;
}

export function verifyOAuthState(value: string | undefined): boolean {
  if (!value) return false;
  const [nonce, signature] = value.split(".");
  const secret = stateKey();
  if (!nonce || !signature || !secret) return false;
  const expected = createHmac("sha256", secret).update(nonce).digest();
  const actual = Buffer.from(signature, "base64url");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function googleAuthorizationUrl(state: string): string {
  const { clientId, callback } = config();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", callback);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scope);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);
  return url.href;
}

export async function exchangeGoogleCode(code: string, fetchImpl: typeof fetch = fetch): Promise<{ accessToken: string; expiresIn: number }> {
  const { clientId, clientSecret, callback } = config();
  const body = new URLSearchParams({
    code, client_id: clientId, client_secret: clientSecret,
    redirect_uri: callback, grant_type: "authorization_code",
  });
  const response = await fetchImpl("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body, signal: AbortSignal.timeout(10_000), cache: "no-store", redirect: "error",
  });
  if (!response.ok) throw new Error(`Google OAuth token exchange failed (${response.status}).`);
  const value: unknown = await response.json();
  if (!value || typeof value !== "object" || typeof (value as { access_token?: unknown }).access_token !== "string") {
    throw new Error("Google OAuth token response is invalid.");
  }
  const expiresIn = (value as { expires_in?: unknown }).expires_in;
  return { accessToken: (value as { access_token: string }).access_token, expiresIn: typeof expiresIn === "number" && expiresIn > 0 ? expiresIn : 3600 };
}
