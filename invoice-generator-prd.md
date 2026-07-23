# PRD: Invoice Generator (BS Moment Edition)

## Problem Statement

Small event/creative businesses like BS Moment currently build invoices manually (e.g. in Canva or similar design tools), re-entering client details, line items, and totals from scratch every time. This is slow, error-prone for calculations (subtotal, DP, remaining balance), and produces inconsistent output. There's no fast way to generate a branded, on-model invoice without touching a design tool.

## Solution

A lean, stateless web app where the user fills a form (client info, line items, payment terms) and instantly generates a branded, print/export-ready invoice matching BS Moment's visual identity, downloadable as a PDF. No account or login required — business details (logo, bank account, default terms) are remembered locally in the browser so they don't need to be retyped each time.

## User Stories

1. As a business owner, I want to create an invoice without logging in, so that I can generate one quickly without setup friction.
2. As a business owner, I want my logo, business name, and bank account details remembered between visits, so that I don't retype them for every invoice.
3. As a business owner, I want to enter a client's name and phone number, so that the invoice is addressed correctly.
4. As a business owner, I want an auto-generated or manually entered invoice number, so that I can track invoices sequentially.
5. As a business owner, I want to set the invoice date, so that it reflects when the invoice was issued.
6. As a business owner, I want to add multiple line items with description, price, and quantity, so that I can itemize services (e.g. "Moment Essential," "add on Dazzcam video").
7. As a business owner, I want the total per line item to calculate automatically (price × qty), so that I don't do manual math.
8. As a business owner, I want the subtotal to sum automatically across all line items, so that the total is always accurate.
9. As a business owner, I want to optionally apply a down payment (DP) as a percentage, so that I can invoice for partial payment.
10. As a business owner, I want the remaining balance (Pelunasan) to calculate automatically as subtotal minus DP, so that I don't compute it by hand.
11. As a business owner, I want to toggle DP mode on/off, so that some invoices can show full payment only.
12. As a business owner, I want to enter payment method details (account name, bank name, account number), so that the client knows where to pay.
13. As a business owner, I want to enter terms and conditions as a bullet list, so that policies like "Cancelled = DP Hangus" are visible on every invoice.
14. As a business owner, I want default terms to pre-fill from my saved business info, so that I don't retype standard policies every time.
15. As a business owner, I want a secondary contact number in the footer, so that clients know where to ask questions.
16. As a business owner, I want the invoice to visually match my brand (BS Moment's cream background, pink watercolor florals, rose/brown color palette, serif branding), so that it looks professional and on-brand.
17. As a business owner, I want to preview the invoice before exporting, so that I can check for mistakes.
18. As a business owner, I want to export the finished invoice as a PDF, so that I can send it to clients via WhatsApp or email.
19. As a business owner, I want the exported PDF to visually match the on-screen preview exactly (fonts, colors, decorative background), so that there's no surprise in the final file.
20. As a business owner, I want the form to reset or offer a "new invoice" action after export, so that I can quickly create the next one.
21. As a returning business owner, I want previously entered business info (logo, account details, default terms) to persist across browser sessions without an account, so that repeat use is fast.
22. As a business owner using a phone, I want the form and preview to work responsively, so that I can generate invoices on mobile.

## Implementation Decisions

**Stack**: Next.js + Tailwind CSS, deployed on Vercel. No backend database, no authentication.

**Data persistence**
- No login/accounts. No server-side user data.
- Two logical data groups:
  - **Business profile** (logo as base64, business name, account name, bank name, account number, secondary contact number, default terms list) — stored in browser `localStorage`, pre-filled on return visits, editable at any time.
  - **Invoice-specific data** (client name, client phone, invoice number, date, line items, DP toggle/percentage) — fresh per invoice, not persisted, except terms which default from the business profile but remain editable per-invoice.
- No cross-device sync. No invoice history/database — each invoice is generate-and-export, not stored server-side.

**Data model**
```
BusinessProfile {
  logoBase64: string
  businessName: string
  accountName: string
  bankName: string
  accountNumber: string
  contactNumber: string
  defaultTerms: string[]
}

Invoice {
  invoiceNumber: string
  date: string
  clientName: string
  clientPhone: string
  lineItems: { description: string, price: number, qty: number }[]
  dpEnabled: boolean
  dpPercent: number
  terms: string[]
}

Derived values:
  lineTotal = price * qty
  subtotal = sum(lineTotal)
  dpAmount = dpEnabled ? subtotal * (dpPercent / 100) : 0
  pelunasan = subtotal - dpAmount   // equals subtotal if DP disabled
```

**Visual design (fixed single template, not user-switchable)**
- Background: static cream (#FBF4EC) base with pink watercolor blob decorations (top-left, bottom-right) and thin-line floral illustration, exported as one background asset for both screen and PDF rendering consistency.
- Palette: rose/pink accent (#C2185B) for section labels and headers, dark brown (#3E2723) for body text, gold-brown (#b89c7d / #9c7b5a) for rules and line-art.
- Typography: Cormorant Garamond (serif, display) for headings/labels/logo type; Jost (sans-serif) for body copy and data.
- Logo: static "BS MOMENT / Event Content Creator" wordmark, outlined serif style, fixed asset (not user-editable, unlike the general-purpose invoice generator's original "logo upload" feature — for this brand-specific build the logo is hardcoded).
- Layout sections, top to bottom: header (logo + floral illustration) → client/invoice meta block → divider rule → line items table → payment method + totals (two-column) → terms/conditions bullet list → footer (contact info + brand name).

**PDF export**
- Render the exact on-screen HTML/CSS layout and capture via html2canvas + jsPDF, since the background is a static image layer rather than redrawn vector art — avoids fidelity mismatches between preview and export.

**Scope note vs. earlier general-purpose PRD**
- Original v1 PRD included login and user-uploadable logo. Both are removed for this iteration: no login (per product decision), and logo is a fixed brand asset rather than an upload field, since this build is brand-specific to BS Moment rather than a multi-tenant tool.

## Testing Decisions

- Unit test the calculation module in isolation: line total, subtotal, DP amount, and pelunasan, covering DP enabled/disabled and edge cases (zero qty, zero price, 100% DP, no line items).
- Unit test localStorage read/write for business profile (save, load, missing-key fallback to empty defaults).
- Manual/visual test: compare rendered invoice and exported PDF side-by-side against the reference BS Moment invoice for layout and color fidelity.
- No component requires auth-related testing since there is no auth layer.

## Out of Scope

- User accounts, login, or any server-side persistence of invoices.
- Multi-template/theme switching — this build is one fixed BS Moment visual design.
- Invoice history, search, or dashboard of past invoices.
- Multi-currency or tax calculation.
- Editable/uploadable logo (fixed to BS Moment brand asset for this build).
- Cross-device sync of business profile data.

## Further Notes

- If BS Moment later wants to reuse this generator for a different sub-brand or client, the fixed background/logo/palette would need to become configurable — currently intentionally hardcoded to keep v1 lean.
- Preview HTML (`invoice-preview.html`) built earlier in this conversation with sample data ("Poppy" invoice) serves as the visual reference for implementation; decorative background elements there are CSS/SVG approximations and should be replaced with the actual exported background asset from the source PDF/Canva file when available.
