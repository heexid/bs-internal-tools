// Hardcoded BS Moment brand wordmark (fixed asset — not user-editable in this build).
// Outlined serif style rendered as text so it stays crisp in the html2canvas PDF export.
export default function Logo() {
  return (
    <div className="brand-logo">
      <div className="brand-logo__mark">BS MOMENT</div>
      <div className="brand-logo__tagline">Event Content Creator</div>
    </div>
  )
}
