import { describe, it, expect, beforeEach } from 'vitest'
import { loadProfile, saveProfile, emptyProfile, normalizeTerms, STORAGE_KEY } from './storage.js'

describe('business profile storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('falls back to empty defaults when nothing is stored', () => {
    expect(loadProfile()).toEqual(emptyProfile)
  })

  it('saves and loads a profile round-trip', () => {
    const profile = {
      ...emptyProfile,
      accountName: 'Budi Santoso',
      bankName: 'BCA',
      accountNumber: '1234567890',
    }
    expect(saveProfile(profile)).toBe(true)
    expect(loadProfile()).toEqual(profile)
  })

  it('merges stored data onto defaults so new fields are never undefined', () => {
    // Simulate an older payload missing a field added later.
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ accountName: 'Old User' }))
    const loaded = loadProfile()
    expect(loaded.accountName).toBe('Old User')
    expect(loaded.defaultTerms).toEqual(emptyProfile.defaultTerms)
  })

  it('recovers from corrupt JSON by returning defaults', () => {
    localStorage.setItem(STORAGE_KEY, '{not valid json')
    expect(loadProfile()).toEqual(emptyProfile)
  })

  it('migrates a legacy string[] terms field to an HTML bullet list', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ defaultTerms: ['Term A', 'Term B'] })
    )
    expect(loadProfile().defaultTerms).toBe('<ul><li>Term A</li><li>Term B</li></ul>')
  })
})

describe('normalizeTerms', () => {
  it('wraps a string array into a bullet list', () => {
    expect(normalizeTerms(['a', 'b'])).toBe('<ul><li>a</li><li>b</li></ul>')
  })
  it('drops empty entries', () => {
    expect(normalizeTerms(['a', '', '  '])).toBe('<ul><li>a</li></ul>')
  })
  it('returns an empty string for an empty array', () => {
    expect(normalizeTerms([])).toBe('')
  })
  it('passes HTML strings through unchanged', () => {
    expect(normalizeTerms('<ul><li>x</li></ul>')).toBe('<ul><li>x</li></ul>')
  })
  it('returns empty string for non-string, non-array input', () => {
    expect(normalizeTerms(undefined)).toBe('')
    expect(normalizeTerms(null)).toBe('')
  })
})
