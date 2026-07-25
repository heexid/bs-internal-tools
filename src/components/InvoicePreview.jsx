import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Logo from './Logo.jsx'
import { lineTotal, computeTotals, formatRupiah } from '../calc.js'

// A4 portrait at 96dpi.
const PAGE_H = 1123
const PAD_V = 64 // vertical padding of the page body (matches CSS)
const CONTENT_H = PAGE_H - PAD_V * 2
const SAFETY = 20 // conservative slack so content never overflows/clips a page

// ---------- Shared building blocks (used by both measurement and real pages) ----------

function HeaderBlock() {
  return (
    <header className="inv-header">
      <Logo />
      <div className="inv-header__title">
        <span className="inv-title">INVOICE</span>
      </div>
    </header>
  )
}

function MetaBlock({ invoice }) {
  return (
    <>
      <section className="inv-meta">
        <div className="inv-meta__col">
          <span className="inv-label">Billed To</span>
          <div className="inv-meta__value inv-meta__value--client">{invoice.clientName || '—'}</div>
          <div className="inv-meta__sub">{invoice.clientPhone || ''}</div>
        </div>
        <div className="inv-meta__col inv-meta__col--right">
          <div className="inv-meta__row">
            <span className="inv-label">Invoice No.</span>
            <span className="inv-meta__value">{invoice.invoiceNumber || '—'}</span>
          </div>
          <div className="inv-meta__row">
            <span className="inv-label">Date</span>
            <span className="inv-meta__value">{formatDate(invoice.date)}</span>
          </div>
        </div>
      </section>
      <hr className="inv-rule" />
    </>
  )
}

function TableHead() {
  return (
    <thead>
      <tr>
        <th className="col-desc">Description</th>
        <th className="col-price">Price</th>
        <th className="col-qty">Qty</th>
        <th className="col-total">Total</th>
      </tr>
    </thead>
  )
}

function ItemRow({ item }) {
  return (
    <tr>
      <td className="col-desc">{item.description || '—'}</td>
      <td className="col-price">{formatRupiah(item.price)}</td>
      <td className="col-qty">{Number(item.qty) || 0}</td>
      <td className="col-total">{formatRupiah(lineTotal(item.price, item.qty))}</td>
    </tr>
  )
}

function SummaryBlock({ profile, invoice, totals }) {
  return (
    <section className="inv-summary">
      <div className="inv-payment">
        <span className="inv-label">Payment Method</span>
        <div className="inv-payment__line">{profile.bankName || '—'}</div>
        <div className="inv-payment__line inv-payment__line--strong">
          {profile.accountNumber || '—'}
        </div>
        <div className="inv-payment__line">a/n {profile.accountName || '—'}</div>
      </div>
      <div className="inv-totals">
        <div className="inv-totals__row">
          <span>Subtotal</span>
          <span>{formatRupiah(totals.subtotal)}</span>
        </div>
        {invoice.dpEnabled && (
          <div className="inv-totals__row">
            <span>Deposit ({invoice.dpPercent || 0}%)</span>
            <span>{formatRupiah(totals.dpAmount)}</span>
          </div>
        )}
        <div className="inv-totals__row inv-totals__row--grand">
          {/* Label stays "Total" whether or not DP is enabled. */}
          <span>Total</span>
          <span>{formatRupiah(totals.pelunasan)}</span>
        </div>
      </div>
    </section>
  )
}

function TermsBlock({ termsHtml }) {
  // Treat empty/whitespace-only rich text as "no terms".
  const isEmpty = !termsHtml || termsHtml.replace(/<br\s*\/?>|&nbsp;|<\/?[a-z][^>]*>|\s/gi, '') === ''
  if (isEmpty) return null
  return (
    <section className="inv-terms">
      <span className="inv-label">Terms &amp; Conditions</span>
      <div className="inv-terms__content" dangerouslySetInnerHTML={{ __html: termsHtml }} />
    </section>
  )
}

function FooterBlock({ profile, pageIndex, pageCount }) {
  return (
    <footer className="inv-footer">
      <div className="inv-footer__left">
        <span className="inv-footer__label">MORE INFORMATION</span>
        {profile.contactNumber && (
          <span className="inv-footer__phone">{profile.contactNumber}</span>
        )}
      </div>
      <div className="inv-footer__center">
        {pageCount > 1 && (
          <span className="inv-footer__page">
            Page {pageIndex + 1}/{pageCount}
          </span>
        )}
      </div>
      <span className="inv-footer__brand">{profile.businessName || 'BSMOMENT'}</span>
    </footer>
  )
}

// ---------- Pagination ----------

// Greedily pack measured item heights into A4 pages, reserving room for the
// per-page header, the (last-page) totals/terms tail, and the pinned footer.
function paginate({ itemHeights, firstHead, contHead, tailH, footerH }) {
  const budget = CONTENT_H - footerH - SAFETY
  const pages = []
  let current = []
  let used = firstHead
  let head = firstHead

  for (let i = 0; i < itemHeights.length; i++) {
    const h = itemHeights[i]
    if (current.length > 0 && used + h > budget) {
      pages.push(current)
      current = []
      head = contHead
      used = head
    }
    current.push(i)
    used += h
  }
  pages.push(current)

  // Fit the totals/terms tail on the last page, or push it to a fresh page.
  if (used + tailH > budget) {
    pages.push([])
  }

  return pages.map((items, idx) => ({
    items,
    isFirst: idx === 0,
    isLast: idx === pages.length - 1,
  }))
}

// ---------- Main component ----------

const PAGE_W = 794

const InvoicePreview = forwardRef(function InvoicePreview({ profile, invoice }, ref) {
  // Skip blank line items (no description and no price) so they don't print as
  // "—  Rp 0" rows. They remain editable in the form.
  const items = (invoice.lineItems || []).filter(
    (it) => (it.description && it.description.trim() !== '') || String(it.price || '').trim() !== ''
  )
  const termsHtml = invoice.terms || ''
  const totals = computeTotals(invoice)

  // Refs into the hidden measurement layer.
  const mHeader = useRef(null)
  const mMeta = useRef(null)
  const mTail = useRef(null)
  const mFooter = useRef(null)
  const mRows = useRef([])

  const [pages, setPages] = useState([{ items: items.map((_, i) => i), isFirst: true, isLast: true }])

  // Pre-rasterize the ornaments to PNG so they export to PDF (html2canvas-safe).
  const [ornaments, setOrnaments] = useState({ wa: WATERCOLOR, floral: FLORAL })
  useEffect(() => {
    let alive = true
    Promise.all([svgToPng(WATERCOLOR_SVG, 512), svgToPng(FLORAL_SVG, 260)]).then(([wa, floral]) => {
      if (alive) setOrnaments({ wa: wa || WATERCOLOR, floral: floral || FLORAL })
    })
    return () => {
      alive = false
    }
  }, [])

  useLayoutEffect(() => {
    const h = (el) => (el ? el.getBoundingClientRect().height : 0)
    const headerH = h(mHeader.current)
    const metaH = h(mMeta.current)
    const tailH = h(mTail.current)
    const footerH = h(mFooter.current)
    const itemHeights = items.map((_, i) => h(mRows.current[i]))

    // Table head (~32px) is repeated on every page; fold it into the header cost.
    const tableHead = 34
    const firstHead = headerH + metaH + tableHead
    const contHead = headerH + tableHead

    setPages(paginate({ itemHeights, firstHead, contHead, tailH, footerH }))
    // Recompute pagination on ANY invoice/profile change so the preview stays live.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(invoice), JSON.stringify(profile)])

  // Scale the A4 pages down to fit narrow screens (never up past 1:1). Export
  // handles its own sizing (it forces natural A4 on the DOM before capture), so
  // this only ever concerns the on-screen preview.
  const fitRef = useRef(null)
  const [fitScale, setFitScale] = useState(1)
  useLayoutEffect(() => {
    const el = fitRef.current
    if (!el) return
    const pagesEl = el.querySelector('.invoice-pages')
    const fit = () => {
      const parent = el.parentElement
      let avail = el.clientWidth
      if (parent) {
        const cs = getComputedStyle(parent)
        avail = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      }
      const s = Math.min(1, avail / PAGE_W)
      setFitScale(s)
      el.style.width = PAGE_W * s + 'px'
      el.style.height = (pagesEl ? pagesEl.offsetHeight : 0) * s + 'px'
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, JSON.stringify(invoice), JSON.stringify(profile)])

  const pageCount = pages.length

  return (
    <div className="preview-fit" ref={fitRef}>
      <div
        className="invoice-pages"
        id="invoice-sheet"
        ref={ref}
        style={fitScale !== 1 ? { transform: `scale(${fitScale})`, transformOrigin: 'top left' } : undefined}
      >
        {pages.map((page, pIdx) => (
          <div className="invoice-page" key={pIdx}>
            <PageBackground wa={ornaments.wa} floral={ornaments.floral} />
            <div className="invoice-body">
              <HeaderBlock />
              {page.isFirst && <MetaBlock invoice={invoice} />}
              {(page.items.length > 0 || page.isFirst) && (
                <table className="inv-table">
                  <TableHead />
                  <tbody>
                    {page.items.length === 0 && page.isFirst ? (
                      <tr>
                        <td colSpan={4} className="inv-empty">No items yet.</td>
                      </tr>
                    ) : (
                      // `pages` (derived in a layout effect) can lag one render behind
                      // `items` after a delete, so guard against now-missing indices.
                      page.items.map((i) => (items[i] ? <ItemRow key={i} item={items[i]} /> : null))
                    )}
                  </tbody>
                </table>
              )}

              {page.isLast && <SummaryBlock profile={profile} invoice={invoice} totals={totals} />}
              {page.isLast && <TermsBlock termsHtml={termsHtml} />}

              <FooterBlock profile={profile} pageIndex={pIdx} pageCount={pageCount} />
            </div>
          </div>
        ))}
      </div>

      {/* Hidden measurement layer (outside the scaled node so heights stay natural). */}
      <div className="invoice-measure" aria-hidden="true">
        <div className="measure-body">
          <div ref={mHeader}><HeaderBlock /></div>
          <div ref={mMeta}><MetaBlock invoice={invoice} /></div>
          <table className="inv-table">
            <TableHead />
            <tbody>
              {items.map((item, i) => (
                <tr key={i} ref={(el) => (mRows.current[i] = el)}>
                  <td className="col-desc">{item.description || '—'}</td>
                  <td className="col-price">{formatRupiah(item.price)}</td>
                  <td className="col-qty">{Number(item.qty) || 0}</td>
                  <td className="col-total">{formatRupiah(lineTotal(item.price, item.qty))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div ref={mTail}>
            <SummaryBlock profile={profile} invoice={invoice} totals={totals} />
            <TermsBlock termsHtml={termsHtml} />
          </div>
          <div ref={mFooter}>
            <FooterBlock profile={profile} pageIndex={0} pageCount={2} />
          </div>
        </div>
      </div>
    </div>
  )
})

// Ornaments are data-URI SVG *images*: the browser rasterizes them (gradients +
// blur baked in) and html2canvas captures images reliably — unlike CSS
// filter: blur() and inline `currentColor` SVGs, which the PDF export drops.

// Soft watercolor drop: organic blob + radial gradient fading to transparent,
// with a Gaussian blur for smooth, bleeding edges.
const WATERCOLOR_SVG = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>
  <defs>
    <radialGradient id='g' cx='44%' cy='40%' r='60%'>
      <stop offset='0%' stop-color='#f4b7cc' stop-opacity='0.9'/>
      <stop offset='42%' stop-color='#efa6be' stop-opacity='0.6'/>
      <stop offset='74%' stop-color='#eaa0ba' stop-opacity='0.25'/>
      <stop offset='100%' stop-color='#eaa0ba' stop-opacity='0'/>
    </radialGradient>
    <filter id='b' x='-25%' y='-25%' width='150%' height='150%'>
      <feGaussianBlur stdDeviation='3.2'/>
    </filter>
  </defs>
  <path filter='url(#b)' fill='url(#g)'
    d='M50 5 C 71 4 90 20 93 43 C 96 66 82 90 57 94 C 33 98 10 82 6 57 C 2 33 22 8 50 5 Z'/>
</svg>`

// Thin gold-brown floral line with small dots.
const FLORAL_SVG = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120' fill='none'>
  <path d='M10 110 C 40 90, 30 50, 60 40 M60 40 C 55 25, 70 15, 85 20 M60 40 C 75 45, 90 35, 95 22 M60 40 C 50 55, 60 70, 78 68'
    stroke='#b89c7d' stroke-width='1.2' stroke-linecap='round'/>
  <circle cx='85' cy='20' r='3' fill='#b89c7d'/>
  <circle cx='95' cy='22' r='2.5' fill='#b89c7d'/>
  <circle cx='78' cy='68' r='2.5' fill='#b89c7d'/>
</svg>`

const WATERCOLOR = `data:image/svg+xml,${encodeURIComponent(WATERCOLOR_SVG)}`
const FLORAL = `data:image/svg+xml,${encodeURIComponent(FLORAL_SVG)}`

// Rasterize an SVG string to a PNG data URI. html2canvas cannot render SVG images
// that use gradients/filters, but it renders PNGs perfectly — so we bake the
// browser's native SVG output (gradient + blur included) into a PNG for the PDF.
function svgToPng(svg, size) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = size
      c.height = size
      c.getContext('2d').drawImage(img, 0, 0, size, size)
      try {
        resolve(c.toDataURL('image/png'))
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
  })
}

function PageBackground({ wa, floral }) {
  return (
    <div className="invoice-bg" aria-hidden="true">
      <img className="blob blob--tl" src={wa} alt="" />
      <img className="blob blob--br" src={wa} alt="" />
      <img className="floral floral--tr" src={floral} alt="" />
      <img className="floral floral--bl" src={floral} alt="" />
    </div>
  )
}

// "23 Oct 2026" — 3-letter month, matching the form's Date field.
function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d)) return iso
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default InvoicePreview
