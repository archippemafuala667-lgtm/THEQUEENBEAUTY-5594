# The Queen — Design System

## Brand
"The Queen" — multi-category boutique (parfums, mode/pagne, maquillage, bijoux, pâtisserie).
Positioning: luxury-but-accessible, feminine, elegant, warm.

## Typography
- Display / headings: **Playfair Display** (serif, elegant, luxury editorial feel)
- Body / UI: **Poppins** (clean, modern, legible)
- Loaded via Google Fonts in index.html. Headings use wide tracking on eyebrow labels, tight leading on big display type.

## Color — Default ("normal") season
- Background: `#FBF7F2` (warm ivory)
- Ink/Text: `#211714` (near-black warm)
- Primary / Gold: `#C9A24B` (muted gold) — accents, CTAs, borders
- Gold light: `#E8CD8A`
- Rose: `#C98A93` (dusty rose) — secondary accent
- Rose light: `#F3D9DD`
- Black: `#15100E` (header/footer, dark sections)
- Surface card: `#FFFFFF`
- Success/Error kept muted, not neon.

## Seasonal themes (module-driven, see seasons.ts)
Each theme swaps CSS variables + hero copy + decorative motif + featured category tags. Applied via a `data-season` attribute on `<html>`.

1. **normal** (default): gold/rose/black, no extra decoration.
2. **valentine** (Feb 1–14): rose `#E85D75`, red `#C9184A`, gold `#D4A574`; motif = small floral/heart accents; copy about romance/perfume/gifting.
3. **halloween** (Oct 1–31): orange `#E8722C`, black `#15100E`, violet `#6B3FA0`; motif = subtle bat/pumpkin accents; copy about "édition spéciale" dark glam.
4. **noel** (Dec 1–26): red `#B3202D`, green `#1F5C3D`, gold `#D4AF37`, white; motif = snow/ornament accents; gift-set copy.
5. **nouvelan** (Dec 27–Jan 15): gold `#D4AF37`, black, silver `#C7C9CC`; motif = confetti/sparkle; "soirée" copy.

Manual override stored server-side (settings table) — takes priority over date-based detection; admin toggle in `/admin`.

## Layout
- Max width container 1280px, generous padding (24px mobile, 64–96px desktop).
- Mobile-first grid: 2 cols mobile → 3 tablet → 4 desktop for product grids.
- Cards: soft shadow, 2px hairline gold border on hover, no heavy rounded-corner sameness — use a mix of rounded-xl cards with a signature clipped corner accent (small gold triangle top-right) instead of generic rounded rectangles everywhere.
- Header: fixed, translucent-on-scroll blur, logo left, nav center, icons (search, account/social, cart) right.
- Recurring decorative badge: small circular gold badge with "25" in a corner of hero/footer sections (per brief) — subtle, decorative, not a discount claim.

## Motion
- Staggered fade/slide-up on hero + product grid on load (CSS keyframes, respects prefers-reduced-motion).
- Cart drawer slides in from right.

## Imagery
No real product photography supplied. Product/media placeholders use a signature "styled placeholder" component: soft gold/rose gradient background + thin gold frame + centered line-icon per category (perfume bottle, hanger, lipstick, earring, cupcake) + product initial letter — NOT literal photos. This keeps everything on-brand and makes swapping in real CSV image URLs later trivial (component takes an optional imageUrl prop and falls back to the styled placeholder).

Generated brand assets (used sparingly): wordmark logo, default-season hero flatlay, and one hero illustration per season for the homepage banner.

## Components
Header, Footer (with newsletter form + legal links + socials), ProductCard, ProductGrid, FilterBar (category/price/tag + search), SeasonBanner, Badge25, ImagePlaceholder, Gallery (product page), SizeColorSelector, ReviewPlaceholderList, CartDrawer, CheckoutStepper, CsvImportPanel, SeasonAdminPanel, ContactForm, PaymentMethodIcons.
