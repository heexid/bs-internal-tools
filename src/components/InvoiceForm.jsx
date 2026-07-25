import RichTextEditor from './RichTextEditor.jsx'

// Format a raw digit string as Indonesian Rupiah for display in the price field,
// e.g. "2500000" -> "Rp 2.500.000". Empty input stays empty (shows placeholder).
function formatPriceInput(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '')
  if (digits === '') return ''
  return 'Rp ' + Number(digits).toLocaleString('id-ID')
}

// Display an ISO date (YYYY-MM-DD) as "23 Oct 2026" (3-letter month).
function formatDateEN(iso) {
  if (!iso) return ''
  const d = new Date(iso + 'T00:00:00')
  if (isNaN(d)) return iso
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

// Date field the user can either TYPE (native date segments, fast keyboard entry)
// or PICK (native calendar icon). While idle it overlays the friendly
// "23 Juli 2026" format; on focus the overlay hides so the editable segments show.
function DateField({ value, onChange }) {
  return (
    <div className="datefield">
      <input
        type="date"
        className="datefield__native"
        value={value || ''}
        onChange={onChange}
      />
      {value && (
        <span className="datefield__display" aria-hidden="true">
          {formatDateEN(value)}
        </span>
      )}
    </div>
  )
}

// Controlled form for both the business profile (persisted) and the current
// invoice (ephemeral). All state lives in App; this component only renders inputs
// and calls back on change.
export default function InvoiceForm({
  profile,
  invoice,
  onProfileChange,
  onInvoiceChange,
  onSaveProfile,
  profileSaved,
}) {
  const setP = (field) => (e) => onProfileChange({ ...profile, [field]: e.target.value })
  const setI = (field) => (e) => onInvoiceChange({ ...invoice, [field]: e.target.value })

  const updateItem = (index, field, value) => {
    const lineItems = invoice.lineItems.map((it, i) =>
      i === index ? { ...it, [field]: value } : it
    )
    onInvoiceChange({ ...invoice, lineItems })
  }
  const addItem = () =>
    onInvoiceChange({
      ...invoice,
      lineItems: [...invoice.lineItems, { description: '', price: '', qty: 1 }],
    })
  const removeItem = (index) =>
    onInvoiceChange({
      ...invoice,
      lineItems: invoice.lineItems.filter((_, i) => i !== index),
    })

  const setTerms = (html) => onInvoiceChange({ ...invoice, terms: html })

  return (
    <div className="form">
      {/* Business profile */}
      <section className="form__group">
        <div className="form__group-head">
          <h3 className="form__group-title">Business Profile</h3>
        </div>
        <label>Account Name
          <input value={profile.accountName} onChange={setP('accountName')} placeholder="Account holder name" />
        </label>
        <label>Bank
          <input value={profile.bankName} onChange={setP('bankName')} placeholder="e.g. BCA" />
        </label>
        <label>Account Number
          <input value={profile.accountNumber} onChange={setP('accountNumber')} placeholder="1234567890" />
        </label>
        <label>Admin Contact Number
          <input value={profile.contactNumber} onChange={setP('contactNumber')} placeholder="0812xxxxxxx" />
        </label>
        <button type="button" className="btn btn--ghost" onClick={onSaveProfile}>
          {profileSaved ? '✓ Saved' : 'Save Profile'}
        </button>
      </section>

      {/* Invoice meta */}
      <section className="form__group">
        <div className="form__group-head">
          <h3 className="form__group-title">Invoice Details</h3>
        </div>
        <div className="form__row">
          <label>Invoice No.
            <input value={invoice.invoiceNumber} onChange={setI('invoiceNumber')} placeholder="INV-001" />
          </label>
          <label>Date
            <DateField value={invoice.date} onChange={setI('date')} />
          </label>
        </div>
        <label>Client Name
          <input value={invoice.clientName} onChange={setI('clientName')} placeholder="Client name" />
        </label>
        <label>Client Phone
          <input value={invoice.clientPhone} onChange={setI('clientPhone')} placeholder="0812xxxxxxx" />
        </label>
      </section>

      {/* Line items */}
      <section className="form__group">
        <div className="form__group-head">
          <h3 className="form__group-title">Items</h3>
        </div>
        {invoice.lineItems.map((item, i) => (
          <div className="line-item" key={i}>
            <input
              className="line-item__desc"
              value={item.description}
              onChange={(e) => updateItem(i, 'description', e.target.value)}
              placeholder="Description (e.g. Moment Essential)"
            />
            <input
              className="line-item__num line-item__price"
              type="text"
              inputMode="numeric"
              value={formatPriceInput(item.price)}
              onChange={(e) => updateItem(i, 'price', e.target.value.replace(/\D/g, ''))}
              placeholder="Rp 0"
            />
            <input
              className="line-item__num line-item__qty"
              type="number"
              min="1"
              value={item.qty}
              // Allow the field to be cleared while typing, but never let qty settle
              // below 1: a typed 0/negative snaps to 1, and an empty field fills to 1 on blur.
              onChange={(e) => {
                const digits = e.target.value.replace(/[^\d]/g, '')
                updateItem(i, 'qty', digits === '' ? '' : String(Math.max(1, Number(digits))))
              }}
              onBlur={(e) => {
                if (e.target.value === '' || Number(e.target.value) < 1) updateItem(i, 'qty', 1)
              }}
              placeholder="Qty"
            />
            <button
              type="button"
              className="line-item__remove"
              onClick={() => removeItem(i)}
              aria-label="Remove item"
            >
              ×
            </button>
          </div>
        ))}
        <button type="button" className="btn btn--add" onClick={addItem}>
          + Add Item
        </button>
      </section>

      {/* Payment terms / DP */}
      <section className="form__group">
        <div className="form__group-head">
          <h3 className="form__group-title">Payment</h3>
        </div>
        <label className="form__checkbox">
          <input
            type="checkbox"
            checked={invoice.dpEnabled}
            onChange={(e) => onInvoiceChange({ ...invoice, dpEnabled: e.target.checked })}
          />
          Use Deposit (Down Payment)
        </label>
        {invoice.dpEnabled && (
          <label>Deposit (%)
            <input
              type="number"
              min="0"
              max="100"
              value={invoice.dpPercent}
              onChange={(e) => {
                const v = e.target.value
                // Clamp to 0–100 in realtime so the preview never shows e.g. "DP (150%)".
                const clamped = v === '' ? '' : Math.min(100, Math.max(0, Number(v) || 0))
                onInvoiceChange({ ...invoice, dpPercent: clamped })
              }}
            />
          </label>
        )}
        <div className="form__field">
          <span className="form__label" id="terms-label">Terms &amp; Conditions</span>
          <RichTextEditor
            value={invoice.terms || ''}
            onChange={setTerms}
            placeholder="Type terms & conditions…"
            ariaLabel="Terms & Conditions"
          />
        </div>
      </section>
    </div>
  )
}
