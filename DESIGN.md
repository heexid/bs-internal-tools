# Design System — BSMOMENT.ID Invoice

A custom, hand-rolled system. **No UI framework** (no Tailwind, shadcn, MUI, Bootstrap) — everything lives in a single stylesheet, [`src/styles.css`](src/styles.css), built on CSS custom properties with BEM-ish class naming.

---

## 1. Two surfaces

The product deliberately runs two visual modes. Keep them distinct.

| | **App chrome** (editor panel) | **Invoice document** (the A4 artifact) |
| --- | --- | --- |
| Job | Get out of the way | Look like a designed, printed invoice |
| Background | White panel on `#f3ece3` | Cream paper `--cream` |
| Type | Sans throughout | Serif for labels/display + sans for data |
| Density | Compact, functional | Generous, editorial |
| Selector root | `.app__panel`, `.form*` | `.invoice-page`, `.inv-*` |

**Rule:** app-chrome styling never leaks into `.invoice-page`. The document is the deliverable; the editor is scaffolding.

---

## 2. Color

```css
--cream:        #fbf4ec   /* invoice paper */
--rose:         #c2185b   /* brand accent */
--brown:        #3e2723   /* body text */
--gold:         #b89c7d   /* rules, dividers, line-art */
--gold-dark:    #9c7b5a   /* muted secondary text */
--label:        #7a5636   /* form labels (WCAG AA on white) */
--error:        #c0392b
--panel-bg:     #ffffff
--panel-border: #ece0d3
```

**Roles**

- **Rose** is the accent, used sparingly: section labels/table headers, the `INVOICE` wordmark, the grand total, the primary button, the footer's "MORE INFORMATION" label. It is never a background for large areas.
- **Brown** is the only body-text color, and also carries the brand wordmark. Don't introduce greys — this palette is warm, and neutral grey reads as a bug.
- **Gold** carries all structural lines: table rules, the footer divider, the floral ornament. `--gold-dark` is for de-emphasised text on cream.
- **`--label`** exists only because `--gold-dark` on white measures ~3.5:1, below the WCAG AA minimum of 4.5:1 for small text. Use `--label` for anything small on a white form surface; use `--gold-dark` on cream.

**Outside the palette** — status colors that intentionally don't follow the brand, because they carry universal meaning:

```
#22a15d  save-confirmation badge
#25d366  WhatsApp share button
```

---

## 3. Typography

A two-font pairing. Loaded from Google Fonts in [`index.html`](index.html) — Cormorant Garamond at 400/500/600/700, Jost at 300/400/500/600/700.

```css
--serif: 'Cormorant Garamond', Georgia, serif;   /* labels + display */
--sans:  'Jost', -apple-system, system-ui, sans-serif;  /* brand wordmark + all data */
```

The pairing isn't a strict "serif = display, sans = body" split — it's **serif for pink labels and standalone display text, sans for the brand wordmark and every number**. Cormorant uses old-style figures, so `Rp 0` renders with a lowercase-looking zero if it's ever set in serif — **numbers are always sans**, no exceptions. This is why the grand total's label and its amount share one `font-family: var(--sans)` rule rather than being split.

### The micro-label pattern

A recurring device in both surfaces — uppercase-ish, letter-spaced, colored. The two surfaces use different fonts for it (see §1):

| Context | Size | Weight | Tracking | Color | Font |
| --- | --- | --- | --- | --- | --- |
| Invoice labels (`.inv-label`, `.inv-table th`) | 16px | 600 | 1.5px | `--rose` | serif |
| Form labels (`.form label`, `.form__label`) | 11px | 500 | 0.3px | `--label` | sans |

### Document type scale

Sizes as currently authored in `src/styles.css`. Client name uses a distinct, larger size than the other meta values (invoice number, date) for visual weight.

| Element | Size | Weight | Font |
| --- | --- | --- | --- |
| `INVOICE` title | 40px | 500, 6px tracking | serif |
| Brand wordmark (`BSMOMENT.ID`) | 32px | 500, 1px tracking | sans |
| Tagline ("Event Content Creator") | 15px italic | 400 | serif |
| Client name (meta) | 24px | 500 | sans |
| Meta values — invoice no., date | 17px | 500 | sans |
| Section labels & table headers | 16px | 600, uppercase | serif |
| Account number (payment, emphasised) | 17px | 600 | sans |
| Table cells, payment lines, totals rows | 15px | 400 | sans |
| Grand total (label + amount) | 20px | 600 | sans |
| Client phone, terms text | 14px | 400 | sans |
| Footer brand (`BSMOMENT`) | 16px | 500 | sans |
| Footer "MORE INFORMATION" label | 14px | 600, 0.5px tracking | serif |
| Footer text, phone | 13px | 400 | sans |
| Footer page counter | 12px | 400 | sans |

---

## 4. Geometry & motion

```
Radii        14px  section cards
              9px  inputs, buttons, rich-text editor, date field
              50%  circular icons (delete ×, save badge)

Page        794 × 1123 px   A4 at 96dpi, locked via aspect-ratio: 210/297
Page pad    64px vertical / 60px horizontal
Panel       400px fixed (desktop), stacks below 900px

Focus ring  0 0 0 3px rgba(194, 24, 91, 0.1)  + border-color: var(--rose)
Transition  0.15s on color / border-color / box-shadow / background
```

**One focus ring, everywhere.** Text inputs, the date field (`:focus-within`), and the rich-text editor (`:focus-within`) all share it. If you add a control, give it the same ring.

---

## 5. Components

### App chrome

| Component | Class | Notes |
| --- | --- | --- |
| Header block | `.app__header` | Brand + save badge, divider below |
| Save badge | `.save-badge` | Green ✓ circle + last-saved timestamp, updates live on every auto-save (profile and draft) |
| Section card | `.form__group` | `#fefcf9` fill, 14px radius, serif rose title |
| Text input | `.form input` | White, 9px radius, rose focus ring |
| Date field | `.datefield` | A real `<input type="date">` with a formatted overlay (`26 Jul 2026`) shown only while idle, so the user can either type the date (native segments) or pick it (calendar icon) in the same field; on focus the overlay hides |
| Rich-text editor | `.rte` | Toolbar (**B** / *I* / •) over a `contentEditable`; pastes are stripped to plain text |
| Line item | `.line-item` | Description / price / qty / circular delete; qty is forced to a minimum of 1 |
| Buttons | `.btn--primary` · `--ghost` · `--add` · `--wa` | Rose fill · gold outline · full-width dashed · WhatsApp green |
| Action bar | `.app__actions` | Sticky to the bottom, divider above; Export PDF / Share / New Invoice |

### Invoice document

`.invoice-page` → `.invoice-bg` (ornaments) + `.invoice-body` (flex column, footer pinned via `margin-top: auto`).

Blocks in order: `.inv-header` → `.inv-meta` → `.inv-rule` → `.inv-table` → `.inv-summary` → `.inv-terms` → `.inv-footer`.

The footer is a 3-column grid (`1fr auto 1fr`) so the page counter is **geometrically centered** regardless of the text either side, and its decorative floral is tucked into the bottom-left corner margin so it never crosses the footer text.

---

## 6. Ornaments

⚠️ **Read this before editing the background.**

The watercolor blobs and floral line-art are defined as inline SVG strings in [`InvoicePreview.jsx`](src/components/InvoicePreview.jsx), then **rasterized to PNG at runtime** (`svgToPng`) and rendered as `<img>`.

This is not incidental — it's required for PDF export:

- html2canvas **ignores `filter: blur()`**, so a CSS-blurred blob exports hard-edged and broken.
- html2canvas **cannot render SVG gradients or filters**, so the watercolor disappears if used as an SVG `<img>` directly.
- html2canvas **drops inline SVG using `currentColor`**, so the floral vanished until its stroke was made an explicit hex.

Rasterizing to PNG sidesteps all three: the browser renders the SVG natively (gradient + Gaussian blur baked in), and html2canvas reproduces raster images faithfully.

**If you change an ornament:** keep it as an SVG string → PNG pipeline, use explicit hex colors (never `currentColor`), and re-verify the export before shipping.

The watercolor itself is an organic blob path filled with a radial gradient fading to full transparency, softened by `feGaussianBlur` — that's what gives the "drop" feel rather than a flat circle.

---

## 7. PDF export determinism

⚠️ **The exported PDF must be identical regardless of what device or viewport it was exported from.**

The preview scales down on narrow screens (`.preview-fit`, see §5) so the A4 document fits on a phone without clipping. This scaling is purely visual — it must never affect what gets captured for the PDF.

`buildPdf` in [`App.jsx`](src/App.jsx) enforces this directly on the DOM before calling html2canvas:

1. Set `transform: none` and a fixed `width: 794px` on the preview container, undoing any mobile fit-scale.
2. Force a synchronous reflow (`void container.offsetHeight`).
3. Call html2canvas with an explicit `width`/`height`/`windowWidth`/`windowHeight` matching the natural A4 page size (`794 × 1123`), independent of the real browser viewport or device pixel ratio.
4. Restore the container's original inline styles in a `finally` block.

Without this, `getBoundingClientRect()` on a mobile-scaled preview returns the *scaled* size (e.g. `343×485` on a phone instead of `794×1123`), and html2canvas captures at that smaller size — producing a different, misaligned PDF than the one exported from desktop.

**If you touch export or the fit-scaling logic:** verify by capturing at two different viewport widths and confirming the resulting canvas dimensions and content position match exactly.

---

## 8. Accessibility

Decisions already made — preserve them:

- **Label contrast.** `--label` (`#7a5636`) replaced `--gold-dark` on form labels to clear WCAG AA (4.5:1) for small text.
- **Rich-text editor** carries `role="textbox"`, `aria-multiline`, and `aria-label`, since a `contentEditable` div has no implicit accessible name.
- **Focus is always visible** — the rose ring is never removed without a replacement.
- **Decorative ornaments** are `aria-hidden` with empty `alt`.
- **Confirmation before destructive action** — "New Invoice" asks for confirmation when there's invoice content that would be lost.

Known gaps (tracked, not yet done): the terms/date field labels are `<span>`, not `<label>`, so there's no click-to-focus association for the editor.

---

## 9. Extending this

1. **Add a token before adding a value.** No raw hex in component rules — if a color is worth using twice, it belongs in `:root`.
2. **Reuse the micro-label.** New labelled fields use the existing pattern rather than a new size/weight.
3. **Numbers are always sans.** Cormorant's old-style figures render digits incorrectly — never set a monetary value or count in serif.
4. **One focus ring.** New controls get the same treatment.
5. **Never let a form style reach `.invoice-page`.** Scope carefully; the document is what the client sees.
6. **Verify the PDF after any document-side change** — at more than one viewport width. The preview looking right does not guarantee the export is right, and a desktop-only check won't catch a mobile-export regression (see §7).

---

## 10. Deliberate constraints

Per the [PRD](invoice-generator-prd.md), this is a **single-template, brand-specific** build:

- No theme switching, no dark mode, one fixed BSMOMENT.ID look
- Logo is a hardcoded wordmark, not user-uploadable
- Tokens are hardcoded rather than themeable
- Interface and document language is fixed to English

If the generator is ever reused for another sub-brand, the palette, wordmark, and ornaments are the things that must become configurable.
