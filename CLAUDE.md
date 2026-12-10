# Pondi Express website — working notes

The coaching website for Gautam Pothineni (Coached by PondiExpress), replacing the old Squarespace site at www.pondiexpress.com. Built with Eleventy 3, hosted on Cloudflare Pages from this repo's `main` branch. See README.md for where each page lives.

## Voice and copy
- Write in Gautam's own plain coaching voice. No slogans, punchy taglines or AI-sounding phrasing.
- Home page uses first person ("I"); the About page uses third person ("Gautam").
- Don't describe any athlete's past races negatively.
- Discipline order everywhere: running (road, trail, ultra) first, then triathlon, then Hyrox. Triathlon is the main growth area.
- Coaching since October 2019 (first athletes). Full-time coach since 2022; chartered accountant, nine years in tax consulting before that.
- Strength and nutrition are part of every plan, never sold separately.

## Design
- Brand name is written as one word, PondiExpress (header shows Pondi in slate, Express in teal). Exceptions: the terms page text and Deepesh Shah's testimonial keep "Pondi Express" as originally written.
- Fonts: Barlow Condensed (headings), Barlow (body), JetBrains Mono (paces). Gautam tried rounder fonts and preferred these.
- All text sizes come from the `--fs-*` tokens in `src/css/site.css`. Don't add hard-coded font sizes.
- Teal-and-slate palette, always light mode (Gautam chose light for everyone; no dark mode). Buttons are pills.

## Things that must not change
- URLs: `/sign-up/`, `/about/`, `/contact/`, `/termsofuse/` and the four `/blog/<slug>/` posts kept their Squarespace addresses.
- `/termsofuse/` text is Gautam's legal/refund/privacy policy and covers his mobile app. Copy it verbatim; only fix broken links.
- The street address (`site.address`) is required by the payment gateway. It appears under Queries/Grievance officer on `/termsofuse/`, not on `/contact/`.

## Prices (src/_data/site.json)
- Running & Hyrox: ₹6,000 / ₹16,500 / ₹30,000 / ₹54,000 for 1 / 3 / 6 / 12 months.
- Triathlon: ₹8,000 / ₹22,000 / ₹40,000 / ₹72,000.
- Payments: Razorpay Standard Checkout (`functions/api/create-order.js`, `functions/api/verify-payment.js`, `src/js/checkout.js`). It switches on by itself when `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are set in Cloudflare (test keys on Preview, live keys on Production; redeploy after changing). Prices are read from site.json on the server. Without keys the plan buttons fall back to WhatsApp sign-up, paid by UPI or bank transfer. No Razorpay IP whitelist: orders are created from Cloudflare, whose IPs change. Stripe links are kept in site.json but unused (`onlinePayments: false`) after Stripe's verification stalled in Dec 2026. Never put keys in the repo or bank account details on the site.

## Booking calls
- Google Calendar appointment schedule (`site.googleBooking`, short link https://calendar.app.google/AvJo1LqW9PgvkTWg8) is embedded on the Plans page. Calendly (`site.calendly`) is only used if `googleBooking` is empty.

## Blog comments
- Built in: Cloudflare Pages Functions (`functions/api/`) + D1 database `pondiexpress-comments` (binding `DB`). Table is created automatically on first use.
- Spam: Turnstile (site key `site.turnstileSiteKey`, secret `TURNSTILE_SECRET`) + honeypot + 5 comments per 10 minutes per visitor.
- Every comment is pending until Gautam approves it at `/comments-admin/` (password = `ADMIN_KEY` secret, set by Gautam, never shared).
- Bindings and secrets must exist for both Production and Preview in Cloudflare; a redeploy is needed after changing them.
- No email alerts yet: Cloudflare Email Routing would touch the Google Workspace MX records, so don't use it.

## Pending
- Live on Cloudflare Pages (project `pondiexpress`, build `npm run build`, output `_site`, `NODE_VERSION=22`) at pondiexpress.com and www.pondiexpress.com since 11 Nov 2026. DNS is on Cloudflare (nameservers aldo/lila); the domain registration is still with Squarespace Domains until renewal. Google Workspace MX and SPF records live in Cloudflare DNS: never delete them. DKIM is set up.
- New athlete testimonials to add when Gautam sends them.
- Squarespace plan auto-renew is off; it runs until May 2027 as a fallback.
