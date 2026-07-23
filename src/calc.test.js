import { describe, it, expect } from 'vitest'
import {
  lineTotal,
  subtotal,
  dpAmount,
  pelunasan,
  computeTotals,
  formatRupiah,
} from './calc.js'

describe('lineTotal', () => {
  it('multiplies price by qty', () => {
    expect(lineTotal(1500000, 2)).toBe(3000000)
  })
  it('returns 0 for zero qty', () => {
    expect(lineTotal(1500000, 0)).toBe(0)
  })
  it('returns 0 for zero price', () => {
    expect(lineTotal(0, 5)).toBe(0)
  })
  it('coerces string inputs from form fields', () => {
    expect(lineTotal('250000', '3')).toBe(750000)
  })
  it('treats invalid/negative input as 0', () => {
    expect(lineTotal('abc', 2)).toBe(0)
    expect(lineTotal(-100, 2)).toBe(0)
  })
})

describe('subtotal', () => {
  it('sums all line item totals', () => {
    const items = [
      { price: 1000000, qty: 1 },
      { price: 250000, qty: 2 },
    ]
    expect(subtotal(items)).toBe(1500000)
  })
  it('returns 0 for no line items', () => {
    expect(subtotal([])).toBe(0)
  })
  it('returns 0 for non-array input', () => {
    expect(subtotal(undefined)).toBe(0)
  })
})

describe('dpAmount', () => {
  it('returns 0 when DP disabled', () => {
    expect(dpAmount(1000000, false, 50)).toBe(0)
  })
  it('computes percentage when enabled', () => {
    expect(dpAmount(1000000, true, 50)).toBe(500000)
  })
  it('handles 100% DP', () => {
    expect(dpAmount(1000000, true, 100)).toBe(1000000)
  })
  it('clamps percentages above 100', () => {
    expect(dpAmount(1000000, true, 150)).toBe(1000000)
  })
  it('clamps negative percentages to 0', () => {
    expect(dpAmount(1000000, true, -20)).toBe(0)
  })
})

describe('pelunasan', () => {
  it('equals subtotal when DP is 0', () => {
    expect(pelunasan(1000000, 0)).toBe(1000000)
  })
  it('subtracts DP from subtotal', () => {
    expect(pelunasan(1000000, 500000)).toBe(500000)
  })
  it('is 0 when fully paid via 100% DP', () => {
    expect(pelunasan(1000000, 1000000)).toBe(0)
  })
})

describe('computeTotals', () => {
  it('computes all derived values with DP enabled', () => {
    const invoice = {
      lineItems: [{ price: 2000000, qty: 1 }, { price: 500000, qty: 2 }],
      dpEnabled: true,
      dpPercent: 50,
    }
    expect(computeTotals(invoice)).toEqual({
      subtotal: 3000000,
      dpAmount: 1500000,
      pelunasan: 1500000,
    })
  })
  it('pelunasan equals subtotal when DP disabled', () => {
    const invoice = {
      lineItems: [{ price: 2000000, qty: 1 }],
      dpEnabled: false,
      dpPercent: 50,
    }
    expect(computeTotals(invoice)).toEqual({
      subtotal: 2000000,
      dpAmount: 0,
      pelunasan: 2000000,
    })
  })
  it('handles empty invoice', () => {
    expect(computeTotals({ lineItems: [], dpEnabled: false, dpPercent: 0 })).toEqual({
      subtotal: 0,
      dpAmount: 0,
      pelunasan: 0,
    })
  })
})

describe('formatRupiah', () => {
  it('formats with Indonesian thousand separators', () => {
    expect(formatRupiah(1500000)).toBe('Rp 1.500.000')
  })
  it('formats zero', () => {
    expect(formatRupiah(0)).toBe('Rp 0')
  })
  it('rounds fractional amounts', () => {
    expect(formatRupiah(1500000.6)).toBe('Rp 1.500.001')
  })
})
