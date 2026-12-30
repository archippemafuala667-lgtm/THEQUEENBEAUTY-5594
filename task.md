# The Queen — v2 Marketplace Upgrade — Task Tracker

## Scope decisions (stated, proceeding)
- Auth: Better Auth email/password + Runable managed Google (already configured via env, zero extra setup) + email verification + password reset (via Resend if RESEND_API_KEY set, else dev-log fallback — will ask user for key at the end, not blocking).
- Roles: buyer | seller | admin, stored on user via additionalFields.
- Payments: kept as TEST MODE (no live Stripe/PayPal/mobile money keys). Transactions table stores only transactionRef/amount/currency/status/date — never card data. Will offer ask_secrets for Stripe test keys at the end if user wants real test integration.
- Admin bootstrap: seed one admin account, credentials given to user once in chat.
- 2FA: add Better Auth twoFactor plugin for admin/seller accounts if time allows; else mark "available, not enabled" in final report.
- Hero image: generated via image-generation skill (realistic, glamorous Black woman, no silhouette) + diverse gallery images.

## Phases
1. [ ] Schema: extend user (role/phone/birthday/marketing), sellers, products (sellerId/variants/moderation), favorites, reviews, transactions, refunds, reports, promotions, banners, notifications, auditLogs, payouts.
2. [ ] Better Auth wiring (server + web client), auth middleware (withUser/authed/requireRole).
3. [ ] Signup wizard (7 cards) + sign-in + forgot/reset password + verify email + welcome page.
4. [ ] Homepage redesign (hero image, gallery, animations, seasonal, reduced motion toggle).
5. [ ] Marketplace: favorites, reviews on product page, filters modal, seller mini-profile on product.
6. [ ] Seller dashboard: onboarding, products CRUD w/ image upload, orders, revenue/commission, verification status.
7. [ ] Cart/checkout: transactions wiring, idempotency, receipt, refund request.
8. [ ] Admin dashboard: users, sellers, products, orders, transactions, commissions, refunds, reviews, reports, promotions, banners, notifications, stats, roles, audit log, session/2FA.
9. [ ] Seasonal decorations polish (snow/hearts, reduced motion).
10. [ ] Security audit doc (audit.md).
11. [ ] QA pass (build, browser flows, mobile+desktop).
12. [ ] Final report + deliver.

## Notes / blockers
(updated as we go)
