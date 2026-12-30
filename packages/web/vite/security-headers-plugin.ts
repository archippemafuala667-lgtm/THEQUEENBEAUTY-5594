import type { Plugin } from "vite";

/**
 * Injects a Content-Security-Policy <meta> tag into the production HTML (build only — the dev server
 * needs inline scripts for hot reload). Static files are served by the template server, which does not
 * let us set HTTP headers, so the policy travels inside the page itself.
 *
 * - scripts: only our own bundle + Runable analytics (same-origin /runable.js)
 * - styles: own CSS + Google Fonts (inline style attributes are used by the UI)
 * - images: own files, data/blob URLs and any https image (product photos live on the storage bucket)
 * - connections: own API, analytics collectors and the storage bucket (presigned uploads)
 * - no plugins/objects, no <base> hijacking, forms only post to ourselves
 */
export default function securityHeadersPlugin(): Plugin {
  return {
    name: "security-headers-plugin",
    apply: "build",
    enforce: "post",
    transformIndexHtml(html) {
      const s3 = process.env.S3_ENDPOINT ?? "";
      const storage = s3 ? [new URL(s3).origin, "https://*.storage.dev"] : ["https://*.storage.dev"];
      const csp = [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        "media-src 'self' blob:",
        `connect-src 'self' https://r.lilstts.com https://collector.onedollarstats.com https://api.runable.com ${storage.join(" ")}`,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; ");
      return html.replace("<head>", `<head>\n\t\t<meta http-equiv="Content-Security-Policy" content="${csp}" />`);
    },
  };
}
