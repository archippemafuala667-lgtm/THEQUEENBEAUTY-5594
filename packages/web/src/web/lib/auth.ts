import { createAuthClient } from "better-auth/react";
import { managedAuthClient } from "@runablehq/managed-auth/client";
import { twoFactorClient, inferAdditionalFields } from "better-auth/client/plugins";
import type { auth } from "../../api/auth";

const config = {
  applicationId: import.meta.env.VITE_APPLICATION_ID,
  issuer: import.meta.env.VITE_RUNABLE_AUTH_ISSUER,
};

// Google sign-in is only usable when the broker env vars are actually present —
// surfaced to the UI so sign-in screens can hide the button instead of failing silently.
export const isGoogleSignInAvailable = Boolean(config.applicationId && config.issuer);

export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_WEBSITE_URL ?? window.location.origin,
  basePath: "/api/auth",
  plugins: [managedAuthClient(config), twoFactorClient(), inferAdditionalFields<typeof auth>()],
});

export type QueenUser = {
  id: string;
  name: string;
  email: string;
  role?: "buyer" | "seller" | "admin";
  phone?: string | null;
  birthday?: string | null;
  marketingOptIn?: boolean | null;
  accountStatus?: string | null;
};
