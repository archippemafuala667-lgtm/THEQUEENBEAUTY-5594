import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

/**
 * Database schema for "The Queen" marketplace.
 * Table patterns and conventions: skills/app/references/api.md
 * Auth tables (user, session, account, verification, twoFactor) are generated
 * by Better Auth into ./auth-schema.ts and re-exported below.
 */

// Product categories: parfums | vetements | maquillage | bijoux | patisserie
// (kept flexible — sellers can also list under: beaute, cadeaux)
export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  // human/external id, e.g. from CSV (id_produit) — kept for CSV re-imports
  externalId: text("external_id"),
  // owning seller — null means it's a "The Queen" house catalogue product
  sellerId: integer("seller_id"),
  category: text("category").notNull(),
  subCategory: text("sub_category"),
  name: text("name").notNull(),
  brand: text("brand"),
  price: real("price").notNull(),
  currency: text("currency").notNull().default("USD"),
  priceLabel: text("price_label"), // display label e.g. "20.000FC" or "20$"
  packaging: text("packaging"), // e.g. "Box de 6 pièces"
  shortDescription: text("short_description"),
  longDescription: text("long_description"),
  tags: text("tags"), // comma-separated tags for filters (floral, boisé, pagne, chic...)
  imageUrl1: text("image_url_1"),
  imageUrl2: text("image_url_2"),
  imageUrl3: text("image_url_3"),
  sizes: text("sizes"), // comma-separated, optional
  colors: text("colors"), // comma-separated, optional
  variants: text("variants"), // JSON: [{name, options:[{label, priceDelta, stock}]}]
  stock: integer("stock").default(0),
  contact: text("contact"),
  featured: integer("featured", { mode: "boolean" }).default(false),
  isNew: integer("is_new", { mode: "boolean" }).default(false),
  moderationStatus: text("moderation_status").notNull().default("approved"), // approved | pending | rejected
  moderationNote: text("moderation_note"),
  active: integer("active", { mode: "boolean" }).default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Store-wide settings: season override, socials, payment config (all editable via /admin)
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(), // JSON-encoded value
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Orders created from checkout
export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderNumber: text("order_number").notNull().unique(),
  userId: text("user_id"), // nullable — guest checkout allowed
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone"),
  shippingAddress: text("shipping_address"),
  city: text("city"),
  deliveryMethod: text("delivery_method"),
  paymentMethod: text("payment_method"),
  paymentProof: text("payment_proof"), // JSON: [{key,label,number,amount,reference}] — customer's sender number / MoMo transaction ID
  items: text("items").notNull(), // JSON-encoded cart snapshot incl. sellerId/commission per line
  subtotal: real("subtotal").notNull(),
  shippingFee: real("shipping_fee").notNull().default(0),
  total: real("total").notNull(),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("pending"), // pending|pending_verification|paid|processing|shipped|delivered|cancelled|refunded
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Payment transactions — NEVER store card numbers/CVV/bank passwords here.
// Only the transaction reference, amount, currency, date and status.
export const transactions = sqliteTable("transactions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id").notNull(),
  idempotencyKey: text("idempotency_key").notNull().unique(), // prevents double-charging
  provider: text("provider").notNull(), // mobile_money_manual
  transactionRef: text("transaction_ref").notNull().unique(),
  amount: real("amount").notNull(),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("pending"), // pending|succeeded|failed|refunded
  testMode: integer("test_mode", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Refund requests
export const refunds = sqliteTable("refunds", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  transactionId: integer("transaction_id").notNull(),
  orderId: integer("order_id").notNull(),
  amount: real("amount").notNull(),
  reason: text("reason"),
  status: text("status").notNull().default("requested"), // requested|approved|rejected|completed
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Sellers (vendor profiles)
export const sellers = sqliteTable("sellers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().unique(),
  slug: text("slug").notNull().unique(), // unique public identifier, e.g. "atelier-fatou"
  shopName: text("shop_name").notNull(),
  logoUrl: text("logo_url"),
  description: text("description"),
  phone: text("phone"),
  email: text("email"),
  zone: text("zone"), // delivery/coverage area, e.g. "Kinshasa - Gombe"
  categories: text("categories"), // comma-separated
  commissionRate: real("commission_rate").notNull().default(10), // % taken by platform
  verificationStatus: text("verification_status").notNull().default("pending"), // pending|verified|rejected|suspended
  verificationNote: text("verification_note"),
  payoutMethod: text("payout_method"), // mobile_money | bank_transfer
  payoutDetails: text("payout_details"), // JSON, non-sensitive reference info only
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const sellerPayouts = sqliteTable("seller_payouts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sellerId: integer("seller_id").notNull(),
  amount: real("amount").notNull(),
  currency: text("currency").notNull().default("USD"),
  status: text("status").notNull().default("pending"), // pending|paid|failed
  periodStart: integer("period_start", { mode: "timestamp" }),
  periodEnd: integer("period_end", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Favorites (wishlist)
export const favorites = sqliteTable("favorites", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  productId: integer("product_id").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Product reviews
export const reviews = sqliteTable("reviews", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id").notNull(),
  userId: text("user_id").notNull(),
  userName: text("user_name").notNull(),
  rating: integer("rating").notNull(), // 1-5
  comment: text("comment"),
  status: text("status").notNull().default("approved"), // approved|pending|flagged
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Reports / signalements (moderation)
export const reports = sqliteTable("reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  targetType: text("target_type").notNull(), // product|seller|review|user
  targetId: text("target_id").notNull(),
  reporterUserId: text("reporter_user_id"),
  reason: text("reason").notNull(),
  details: text("details"),
  status: text("status").notNull().default("open"), // open|reviewing|resolved|dismissed
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Promotions / discount codes
export const promotions = sqliteTable("promotions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  description: text("description"),
  discountType: text("discount_type").notNull().default("percent"), // percent|fixed
  discountValue: real("discount_value").notNull(),
  active: integer("active", { mode: "boolean" }).default(true),
  startsAt: integer("starts_at", { mode: "timestamp" }),
  endsAt: integer("ends_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Homepage / marketing banners
export const banners = sqliteTable("banners", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  imageUrl: text("image_url"),
  linkUrl: text("link_url"),
  position: integer("position").default(0),
  active: integer("active", { mode: "boolean" }).default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// In-app notifications
export const notifications = sqliteTable("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id"), // null = broadcast to all
  title: text("title").notNull(),
  body: text("body"),
  read: integer("read", { mode: "boolean" }).default(false),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Admin audit log — every sensitive admin action
export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  actorUserId: text("actor_user_id"),
  actorEmail: text("actor_email"),
  action: text("action").notNull(), // e.g. "seller.verify", "product.delete"
  targetType: text("target_type"),
  targetId: text("target_id"),
  meta: text("meta"), // JSON, never store secrets/passwords/card data here
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Roles live HERE (single source of truth, only written server-side by lib/roles.ts).
// The `user.role` column is a display mirror and is never trusted for authorisation.
// DB triggers (database/triggers.ts) cap staff accounts at 6: 1 admin (super admin) + 5 sellers.
export const userRoles = sqliteTable("user_roles", {
  userId: text("user_id").primaryKey(),
  role: text("role").notNull(), // admin | seller
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Contact form submissions
export const contactMessages = sqliteTable("contact_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  message: text("message").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Newsletter subscribers
export const newsletterSubscribers = sqliteTable("newsletter_subscribers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});


export * from "./auth-schema";
