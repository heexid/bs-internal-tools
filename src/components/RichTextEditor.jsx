import { useEffect, useRef } from 'react'

// Minimal WYSIWYG editor: bold, italic, and bullets. Stores content as an HTML
// string. Uses execCommand — deprecated but universally supported, dependency-free.
export default function RichTextEditor({ value, onChange, placeholder, ariaLabel }) {
  const ref = useRef(null)

  // Sync external value in without clobbering the caret while the user types.
  useEffect(() => {
    const el = ref.current
    if (el && el.innerHTML !== (value || '')) {
      el.innerHTML = value || ''
    }
  }, [value])

  const emit = () => onChange(ref.current.innerHTML)

  const exec = (command) => {
    ref.current.focus()
    document.execCommand(command, false, null)
    emit()
  }

  // preventDefault on mousedown keeps the editor's text selection while the
  // toolbar button is clicked, so formatting applies to the selected text.
  const tool = (command) => (e) => {
    e.preventDefault()
    exec(command)
  }

  // Sanitize paste: insert plain text only, so foreign colors/fonts/markup from
  // Word or the web can't leak into the invoice.
  const handlePaste = (e) => {
    e.preventDefault()
    const text = (e.clipboardData || window.clipboardData).getData('text/plain')
    document.execCommand('insertText', false, text)
    emit()
  }

  return (
    <div className="rte">
      <div className="rte__toolbar">
        <button type="button" className="rte__btn" onMouseDown={tool('bold')} title="Tebal (bold)">
          <b>B</b>
        </button>
        <button type="button" className="rte__btn" onMouseDown={tool('italic')} title="Miring (italic)">
          <span className="rte__ital">I</span>
        </button>
        <button
          type="button"
          className="rte__btn"
          onMouseDown={tool('insertUnorderedList')}
          title="Poin (bullet list)"
        >
          <span className="rte__bullet">•</span>
        </button>
      </div>
      <div
        className="rte__editor"
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={ariaLabel}
        onInput={emit}
        onPaste={handlePaste}
        data-placeholder={placeholder}
      />
    </div>
  )
}
