import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { auth } from "./auth";
import { ping } from "./routes/ping";
import { products } from "./routes/products";
import { settings } from "./routes/settings";
import { orders, contact, newsletter } from "./routes/orders";
import { sellers } from "./routes/sellers";
import { users } from "./routes/users";
import { reviews } from "./routes/reviews";
import { upload } from "./routes/upload";
import { admin } from "./routes/admin";
import { withSecurity } from "./middleware/security";
import { startBackupScheduler } from "./services/backup";

// API features are oRPC procedures, one file per feature in ./routes/,
// composed into this router — typed end-to-end via the clients
// (web: src/web/lib/api.ts, mobile: lib/api.ts).
// Keep each routes/ file under 500 lines (`bun run lint` enforces this);
// split into more feature files as they grow.
// Patterns and examples: skills/app/references/api.md
export const router = {
  ping,
  products,
  settings,
  orders,
  contact,
  newsletter,
  sellers,
  users,
  reviews,
  upload,
  admin,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);
// Rare plain-HTTP endpoints (webhooks, streaming, the Better Auth handler)
// register here with full paths, e.g. app.post("/api/webhooks/example", ...)
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

startBackupScheduler();

// Security layer: origin check (CSRF), hardened CORS and response headers.
export default withSecurity(app);
