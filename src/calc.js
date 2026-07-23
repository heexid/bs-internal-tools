// Pure calculation module for invoice totals.
// Kept dependency-free and side-effect-free so it can be unit-tested in isolation.

/** Total for a single line item: price * qty. Guards against NaN/negatives. */
export function lineTotal(price, qty) {
  const p = Number(price) || 0
  const q = Number(qty) || 0
  const total = p * q
  return total > 0 ? total : 0
}

/** Sum of all line item totals. */
export function subtotal(lineItems) {
  if (!Array.isArray(lineItems)) return 0
  return lineItems.reduce((sum, item) => sum + lineTotal(item.price, item.qty), 0)
}

/**
 * Down payment amount.
 * Returns 0 when DP is disabled. Percentage is clamped to [0, 100].
 */
export function dpAmount(sub, dpEnabled, dpPercent) {
  if (!dpEnabled) return 0
  const pct = Math.min(Math.max(Number(dpPercent) || 0, 0), 100)
  return sub * (pct / 100)
}

/**
 * Remaining balance (Pelunasan) = subtotal - DP.
 * Equals the subtotal when DP is disabled.
 */
export function pelunasan(sub, dp) {
  const remaining = sub - dp
  return remaining > 0 ? remaining : 0
}

/** Convenience: compute every derived value from an invoice object in one pass. */
export function computeTotals(invoice) {
  const sub = subtotal(invoice.lineItems)
  const dp = dpAmount(sub, invoice.dpEnabled, invoice.dpPercent)
  return {
    subtotal: sub,
    dpAmount: dp,
    pelunasan: pelunasan(sub, dp),
  }
}

/** Format a number as Indonesian Rupiah, e.g. 1500000 -> "Rp 1.500.000". */
export function formatRupiah(value) {
  const n = Math.round(Number(value) || 0)
  return 'Rp ' + n.toLocaleString('id-ID')
}
