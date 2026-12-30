import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";

/**
 * Security layer wrapped around the whole API (the template-managed CORS config reflects any Origin
 * with credentials; this layer narrows it without touching template files):
 *  - state-changing requests (POST/PUT/PATCH/DELETE) from a foreign Origin are refused (CSRF),
 *  - CORS "allow" headers are stripped from responses to foreign origins,
 *  - hardening headers on every API response, and no caching of private data.
 *
 * Allowed origins: the site's own host, WEBSITE_URL, localhost (dev), *.runable.site previews,
 * plus anything listed (comma-separated) in the ALLOWED_ORIGINS env var (e.g. a custom domain).
 */
function allowedOrigins(): string[] {
  const env = process.env as Record<string, string | undefined>;
  const list = (env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (env.WEBSITE_URL) list.push(env.WEBSITE_URL);
  return list.flatMap((u) => {
    try {
      return [new URL(u).origin];
    } catch {
      return [];
    }
  });
}

function isAllowedOrigin(origin: string, requestHosts: string[]): boolean {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (requestHosts.includes(url.host)) return true;
  if (allowedOrigins().includes(url.origin)) return true;
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return true;
  return url.protocol === "https:" && url.hostname.endsWith(".runable.site");
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const securityMiddleware: MiddlewareHandler = async (c, next) => {
  const origin = c.req.header("origin");
  const hosts = [c.req.header("host"), c.req.header("x-forwarded-host")].filter((h): h is string => !!h);
  const trusted = !origin || isAllowedOrigin(origin, hosts);

  if (!trusted && !SAFE_METHODS.has(c.req.method)) {
    return c.json({ error: "Origine non autorisée." }, 403);
  }

  await next();

  if (!trusted) {
    // Foreign site: the browser must not be allowed to read the response.
    for (const h of ["access-control-allow-origin", "access-control-allow-credentials", "access-control-expose-headers"]) {
      c.res.headers.delete(h);
    }
  }

  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("X-Frame-Options", "DENY");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  c.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  if (c.req.path !== "/api/health") c.header("Cache-Control", "no-store");
};

/** Wraps the template-managed app with the security layer. */
export function withSecurity(inner: Hono): Hono {
  const outer = new Hono();
  outer.use("/api/*", securityMiddleware);
  outer.route("/", inner);
  return outer;
}
