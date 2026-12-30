import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { expo } from "@better-auth/expo";
import { twoFactor } from "better-auth/plugins";
import { runableManagedAuth } from "@runablehq/managed-auth/server";
import { db } from "./database";
import { sendPasswordResetEmail, sendVerificationEmail } from "./services/email";

// Auth for "The Queen" marketplace.
// - email/password (hashed by Better Auth — plaintext passwords are never stored)
// - Google via Runable managed auth (zero extra credentials needed)
// - email verification + password reset (sent via services/email.ts)
// - role/phone/birthday/marketing captured as additional user fields (7-card sign-up wizard)
// - twoFactor (TOTP + backup codes): optional for everyone, REQUIRED for admins (enforced in middleware/auth.ts adminOnly)
export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: process.env.WEBSITE_URL,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  secret: process.env.BETTER_AUTH_SECRET,
  // CSRF / origin check: only our own site (same host as the request, WEBSITE_URL, localhost
  // in dev, Runable preview hosts) and native-app schemes (Expo) are trusted. Any other
  // website origin is rejected by Better Auth for cookie-authenticated requests.
  trustedOrigins: (request) => {
    const origin = request?.headers.get("origin");
    if (!origin) return [];
    try {
      const o = new URL(origin);
      const host = request?.headers.get("x-forwarded-host") ?? request?.headers.get("host");
      const site = process.env.WEBSITE_URL ? new URL(process.env.WEBSITE_URL) : null;
      const ok =
        !/^https?:$/.test(o.protocol) || // native app deep-link schemes (exp://, thequeen://)
        o.host === host ||
        o.host === site?.host ||
        o.hostname === "localhost" ||
        o.hostname.endsWith(".runable.site") ||
        o.hostname.endsWith(".runable.app");
      return ok ? [origin] : [];
    } catch {
      return [];
    }
  },
  // Brute-force protection on the sensitive endpoints (per IP).
  rateLimit: {
    enabled: true,
    window: 60,
    max: 120,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/two-factor/verify-totp": { window: 60, max: 5 },
      "/two-factor/verify-backup-code": { window: 60, max: 5 },
      "/two-factor/enable": { window: 60, max: 5 },
      "/two-factor/disable": { window: 60, max: 5 },
      "/request-password-reset": { window: 300, max: 3 },
      "/reset-password": { window: 300, max: 5 },
      "/send-verification-email": { window: 300, max: 3 },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // account works immediately; verification banner nudges the user
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail(user.email, url);
    },
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail(user.email, url);
    },
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "buyer", // buyer | seller | admin
        input: false, // never settable by the client — role changes only via the admin panel (setUserRole route)
      },
      phone: { type: "string", required: false, input: true },
      birthday: { type: "string", required: false, input: true }, // ISO date, optional
      marketingOptIn: { type: "boolean", required: false, defaultValue: false, input: true },
      accountStatus: {
        type: "string",
        required: false,
        defaultValue: "active", // active | suspended
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh once per day of activity
  },
  plugins: [
    ...runableManagedAuth({
      applicationId: process.env.APPLICATION_ID!,
      issuer: process.env.VITE_RUNABLE_AUTH_ISSUER!,
    }),
    expo(),
    twoFactor({ issuer: "The Queen" }),
  ],
});
