# BSMOMENT.ID · Invoice Generator

A lean, no-login web app for generating branded, print-ready invoices for **BSMOMENT.ID** (event content creator). Fill a form, watch the A4 invoice update live, export a multi-page PDF.

Everything runs in the browser. No accounts, no backend, no database — your data is stored locally and never leaves your machine. The interface and the generated invoice are both in English.

---

## Quick start

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the unit tests (32 tests) |

**Requirements:** Node 18+.

---

## Features

- **No login.** Open it and start typing.
- **Live preview.** Every keystroke updates the A4 invoice beside the form — including the business profile fields, not just the invoice itself.
- **Auto-save.** Both your business profile and the in-progress invoice save to `localStorage` automatically (debounced) — a refresh or accidental tab close won't lose anything. A green ✓ badge shows the last save time. Data only clears when you click **New Invoice**, which asks for confirmation first if there's anything to lose.
- **Rupiah formatting.** Prices format as you type (`2500000` → `Rp 2.500.000`).
- **Quantity guardrails.** Qty defaults to 1 and can never be typed down to 0 or negative — it snaps back to 1 automatically.
- **Deposit (DP).** Optional percentage, clamped 0–100 as you type, with the remaining balance calculated automatically.
- **Rich-text terms.** A single Terms & Conditions editor (bold, italic, bullets) doubles as your saved default — click **Save Profile** to pin the current terms for future invoices. Pasted content is stripped to plain text so foreign fonts/colors can't leak in.
- **Automatic pagination.** Long invoices flow onto additional A4 pages, with the header repeated, totals/terms kept together on the last page, and the footer (with a page counter) pinned to the bottom of every page.
- **PDF export, desktop = mobile.** True multi-page A4 portrait. Export captures the document at a fixed, natural size regardless of viewport, scroll position, or device pixel ratio — the PDF you get is byte-for-byte the same whether you export from a phone or a desktop browser. Also waits for brand fonts to load so the PDF matches the preview exactly. Files are named `INV-23JUL2026-0730PM.pdf`.
- **Share.** Opens the OS share sheet with the PDF attached (WhatsApp shows up there on mobile); falls back to downloading the file and opening WhatsApp Web.
- **Responsive.** On narrow screens the A4 preview scales down to fit instead of being clipped — export is unaffected by this (see above).

---

## How it works

There is no server. The app is a single React tree:

```
App                     state: profile + invoice, PDF export, auto-save
├── InvoiceForm         all inputs (profile, invoice, items, payment)
│   └── RichTextEditor  contentEditable + bold/italic/bullet toolbar
└── InvoicePreview      the A4 document — paginates and renders pages
    └── Logo            fixed BSMOMENT.ID wordmark
```

Two plain modules hold the logic that matters:

- **`src/calc.js`** — all money math (line totals, subtotal, DP, remaining balance, Rupiah formatting). Pure functions, no dependencies, fully unit-tested.
- **`src/storage.js`** — `localStorage` read/write for the business profile and the invoice draft, including migration of older saved formats.

### PDF export

Export renders each on-screen `.invoice-page` to a canvas with **html2canvas**, then places each one as a full-bleed page in a **jsPDF** A4 portrait document.

Three details matter and are easy to regress:

1. **Fonts.** Export waits on `document.fonts.ready` first — otherwise an early export renders in fallback fonts and won't match the preview.
2. **Determinism.** Before capturing, `buildPdf` forces the preview container to its natural A4 size (`transform: none`, fixed `794px` width) and renders html2canvas in a fixed-size window — independent of the viewport, any mobile fit-scaling, or device pixel ratio. Without this, exporting from a scaled-down mobile preview produces a different (smaller/misaligned) PDF than exporting from desktop.
3. **Ornaments.** The watercolor blobs and floral line-art are **PNGs rasterized at runtime from inline SVG**. html2canvas cannot render SVG gradients or `filter: blur()`, and drops inline SVG that relies on `currentColor` — so those are baked into raster images before export. See [DESIGN.md](DESIGN.md#6-ornaments) before touching them.

### Pagination

`InvoicePreview` renders a hidden, off-screen measurement layer containing every block once, measures real heights, then packs line items into fixed A4 pages. The measurement layer sits **outside** the scaled preview node so mobile scaling doesn't corrupt the measurements.

---

## Data & privacy

Two `localStorage` keys, both on your device only:

| Key | Contents |
| --- | --- |
| `bs-moment-business-profile` | Business name, bank/account details, admin contact, default terms |
| `bs-moment-invoice-draft` | The invoice currently being edited |

Nothing is transmitted anywhere. Clearing your browser storage clears your data — there is no backup or sync.

---

## Testing

```bash
npm test
```

32 unit tests cover the calculation module (line totals, subtotal, DP enabled/disabled, 100% DP, clamping, zero/empty/invalid input) and the storage layer (save/load round-trip, missing-key defaults, corrupt JSON recovery, legacy format migration).

The visual layer — invoice layout, pagination, PDF fidelity, and desktop/mobile export consistency — is verified manually against the preview and the exported output.

---

## Scope

Deliberately **out of scope** (see [invoice-generator-prd.md](invoice-generator-prd.md)):

- User accounts, login, or any server-side storage
- Invoice history, search, or a dashboard of past invoices
- Multi-template or theme switching — one fixed BSMOMENT.ID design
- Multi-currency or tax calculation
- An uploadable logo — the wordmark is a fixed brand asset
- Cross-device sync

---

## Tech

React 18 · Vite 5 · Vitest · html2canvas · jsPDF · plain CSS (no UI framework)

Design tokens, typography, components, and the rules for extending the visual system are documented in **[DESIGN.md](DESIGN.md)**.
