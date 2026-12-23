import "server-only";

/** Which optional services are configured. Read at request time, never at build time. */
export const features = () => ({
  google: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  email: !!process.env.SMTP_HOST,
  courier: !!process.env.SHIP24_API_KEY,
});

export function authSecret() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV !== "production") return secret || "development-only-secret-change-me-0123456789";
  throw new Error("BETTER_AUTH_SECRET must be set to at least 32 random characters.");
}

/** Public address of the app, used in emailed links. */
export function appUrl(fallback?: string) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return fallback ?? "http://localhost:3000";
}
