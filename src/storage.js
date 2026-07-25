// localStorage-backed persistence for the BS Moment business profile plus an
// auto-saved draft of the in-progress invoice (so a refresh doesn't lose work).

const STORAGE_KEY = 'bs-moment-business-profile'
const DRAFT_KEY = 'bs-moment-invoice-draft'

// defaultTerms is rich text (HTML) so the terms editor can bold/italic/bullet.
export const emptyProfile = {
  logoBase64: '', // reserved; logo is currently a hardcoded brand asset
  businessName: 'BSMOMENT',
  accountName: '',
  bankName: '',
  accountNumber: '',
  contactNumber: '',
  defaultTerms:
    '<ul><li>Deposit is non-refundable (forfeited upon cancellation)</li>' +
    '<li>Final payment is due 1 day before the event</li></ul>',
}

// Older profiles stored terms as a string[]; convert them to an HTML bullet list.
export function normalizeTerms(value) {
  if (Array.isArray(value)) {
    const items = value
      .filter((t) => String(t).trim() !== '')
      .map((t) => `<li>${t}</li>`)
      .join('')
    return items ? `<ul>${items}</ul>` : ''
  }
  return typeof value === 'string' ? value : ''
}

/** Load the saved business profile, falling back to empty defaults. */
export function loadProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...emptyProfile }
    const parsed = JSON.parse(raw)
    // Merge onto defaults so newly added fields never come back undefined.
    const merged = { ...emptyProfile, ...parsed }
    merged.defaultTerms = normalizeTerms(merged.defaultTerms)
    return merged
  } catch {
    return { ...emptyProfile }
  }
}

/** Persist the business profile. Returns true on success. */
export function saveProfile(profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
    return true
  } catch {
    return false
  }
}

/** Load the auto-saved invoice draft, or null if none. */
export function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const draft = JSON.parse(raw)
    // Guard against a legacy draft that stored terms as a string[].
    draft.terms = normalizeTerms(draft.terms)
    return draft
  } catch {
    return null
  }
}

/** Persist the in-progress invoice draft. */
export function saveDraft(invoice) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(invoice))
    return true
  } catch {
    return false
  }
}

/** Remove the saved draft (e.g. when starting a brand-new invoice). */
export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch {
    /* ignore */
  }
}

export { STORAGE_KEY, DRAFT_KEY }
