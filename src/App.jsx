import { useState, useRef, useCallback, useEffect } from 'react'
import InvoiceForm from './components/InvoiceForm.jsx'
import InvoicePreview from './components/InvoicePreview.jsx'
import { loadProfile, saveProfile, loadDraft, saveDraft, clearDraft } from './storage.js'

function todayISO() {
  // Local date (not UTC) so "today" is correct in the user's timezone.
  const d = new Date()
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

// Auto filename: INV-23JUL2026-0730PM (day + short month + year + 12h time).
function exportFilename() {
  const d = new Date()
  const day = String(d.getDate()).padStart(2, '0')
  const month = d.toLocaleDateString('en-GB', { month: 'short' }).replace(/\./g, '').toUpperCase()
  const year = d.getFullYear()
  let h = d.getHours()
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  const hh = String(h).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `INV-${day}${month}${year}-${hh}${mm}${ampm}`
}

function freshInvoice(profile) {
  return {
    invoiceNumber: '',
    date: todayISO(),
    clientName: '',
    clientPhone: '',
    lineItems: [{ description: '', price: '', qty: 1 }],
    dpEnabled: false,
    dpPercent: 50,
    // Terms default from the business profile (rich-text HTML) but stay editable per-invoice.
    terms: profile.defaultTerms || '',
  }
}

export default function App() {
  const [profile, setProfile] = useState(() => loadProfile())
  // Restore an auto-saved draft if present, else start a fresh invoice.
  const [invoice, setInvoice] = useState(() => loadDraft() || freshInvoice(loadProfile()))
  const [profileSaved, setProfileSaved] = useState(false)
  const [lastSaved, setLastSaved] = useState(null)
  const [exporting, setExporting] = useState(false)
  const sheetRef = useRef(null)

  // Auto-save the in-progress invoice (debounced) so a refresh doesn't lose it.
  useEffect(() => {
    const id = setTimeout(() => {
      saveDraft(invoice)
      setLastSaved(new Date())
    }, 400)
    return () => clearTimeout(id)
  }, [invoice])

  // Auto-save the business profile too — nothing the user types should be lost
  // on refresh. "Simpan Profil" stays as an explicit confirm (it also pins the
  // current Syarat & Ketentuan as the default for future invoices).
  useEffect(() => {
    const id = setTimeout(() => {
      saveProfile(profile)
      setLastSaved(new Date())
    }, 400)
    return () => clearTimeout(id)
  }, [profile])

  const handleSaveProfile = useCallback(() => {
    // Persist the current invoice's terms as the default for next time, so the
    // single Syarat & Ketentuan editor doubles as the saved default.
    const toSave = { ...profile, defaultTerms: invoice.terms }
    setProfile(toSave)
    saveProfile(toSave)
    setProfileSaved(true)
    setTimeout(() => setProfileSaved(false), 2000)
  }, [profile, invoice.terms])

  const handleNewInvoice = useCallback(() => {
    const hasContent =
      invoice.clientName ||
      invoice.invoiceNumber ||
      invoice.lineItems.some((it) => it.description || it.price)
    if (hasContent && !window.confirm('Buat invoice baru? Data invoice saat ini akan dihapus.')) {
      return
    }
    clearDraft()
    setInvoice(freshInvoice(profile))
  }, [profile, invoice])

  // Build the multi-page A4 PDF from the on-screen pages. Shared by export + share.
  const buildPdf = useCallback(async () => {
    // Wait for the brand fonts so the PDF matches the preview (avoids fallback fonts).
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready
    }
    // Lazy-load the heavy PDF libs so they don't bloat first paint.
    const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ])
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const pageW = pdf.internal.pageSize.getWidth()
    const pageH = pdf.internal.pageSize.getHeight()
    const pageEls = sheetRef.current.querySelectorAll('.invoice-page')
    for (let i = 0; i < pageEls.length; i++) {
      const canvas = await html2canvas(pageEls[i], {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FBF4EC',
      })
      const imgData = canvas.toDataURL('image/jpeg', 0.95)
      if (i > 0) pdf.addPage()
      pdf.addImage(imgData, 'JPEG', 0, 0, pageW, pageH)
    }
    return pdf
  }, [])

  const handleExport = useCallback(async () => {
    if (!sheetRef.current) return
    setExporting(true)
    try {
      const pdf = await buildPdf()
      pdf.save(`${exportFilename()}.pdf`)
    } catch (err) {
      console.error('PDF export failed', err)
      alert('Gagal mengekspor PDF. Silakan coba lagi.')
    } finally {
      setExporting(false)
    }
  }, [buildPdf])

  const handleShare = useCallback(async () => {
    if (!sheetRef.current) return
    setExporting(true)
    try {
      const pdf = await buildPdf()
      const fileName = `${exportFilename()}.pdf`
      const file = new File([pdf.output('blob')], fileName, { type: 'application/pdf' })
      // Preferred: OS share sheet with the actual PDF (WhatsApp appears there on mobile).
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: fileName, text: 'Invoice BS Moment' })
      } else {
        // Fallback (no file-share support): download the PDF, then open WhatsApp so
        // the user can attach the just-downloaded file to their chat.
        pdf.save(fileName)
        const msg = `Halo, berikut invoice dari BS Moment. Silakan lampirkan file ${fileName} yang baru saja terunduh.`
        window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener')
      }
    } catch (err) {
      // User cancelling the share sheet throws AbortError — that's not an error.
      if (err && err.name !== 'AbortError') {
        console.error('Share failed', err)
        alert('Gagal membagikan. Silakan coba lagi.')
      }
    } finally {
      setExporting(false)
    }
  }, [buildPdf])

  return (
    <div className="app">
      <aside className="app__panel">
        <div className="app__header">
          <h1 className="app__brand">BS Moment · Invoice</h1>
          {lastSaved && (
            <div className="save-badge" role="status">
              <span className="save-badge__icon" aria-hidden="true">✓</span>
              <span>
                Data tersimpan di browser ·{' '}
                {lastSaved.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          )}
        </div>
        <InvoiceForm
          profile={profile}
          invoice={invoice}
          onProfileChange={setProfile}
          onInvoiceChange={setInvoice}
          onSaveProfile={handleSaveProfile}
          profileSaved={profileSaved}
        />
        <div className="app__actions">
          <button className="btn btn--primary" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Memproses…' : 'Export PDF'}
          </button>
          <button
            className="btn btn--wa"
            onClick={handleShare}
            disabled={exporting}
            title="Bagikan ke WhatsApp"
          >
            Bagikan
          </button>
          <button className="btn btn--ghost btn--new" onClick={handleNewInvoice} disabled={exporting}>
            Invoice Baru
          </button>
        </div>
      </aside>

      <main className="app__preview">
        <InvoicePreview ref={sheetRef} profile={profile} invoice={invoice} exporting={exporting} />
      </main>
    </div>
  )
}
