import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Icon } from './Icons.jsx'

export default function DropSelect({
  value,
  onChange,
  options = [],
  prefix,
  label,
  placeholder = 'Select…',
  icon,
  name,
  align = 'left',
  searchable,
  variant = 'pill',
  className = '',
  ariaLabel,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)
  const listId = useId()

  const normalized = useMemo(
    () => options.map((o) => (Array.isArray(o) ? { value: o[0], label: o[1] } : typeof o === 'object' ? o : { value: o, label: String(o) })),
    [options]
  )

  const current = normalized.find((o) => String(o.value) === String(value))
  const showSearch = searchable ?? normalized.length > 8
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return normalized
    return normalized.filter((o) => String(o.label).toLowerCase().includes(q))
  }, [normalized, query])

  useEffect(() => {
    if (!open) {
      setQuery('')
      return
    }
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const pick = (val) => {
    onChange?.(val)
    setOpen(false)
  }

  return (
    <div ref={rootRef} className={`dd ${variant === 'field' ? 'dd-field' : 'dd-pill'} ${open ? 'open' : ''} ${className}`}>
      {name && <input type="hidden" name={name} value={value ?? ''} />}
      <button
        type="button"
        className="dd-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel || label || prefix || placeholder}
        onClick={() => setOpen((v) => !v)}
      >
        {icon && <span className="dd-ic">{icon}</span>}
        <span className="dd-val">
          {label && <small className="dd-lbl">{label}</small>}
          <span className="dd-txt">
            {prefix && <em className="dd-pre">{prefix} </em>}
            <b>{current ? current.label : placeholder}</b>
          </span>
        </span>
        <span className="dd-chev" aria-hidden="true">
          <Icon n="chevD" size={14} sw={2.3} />
        </span>
      </button>

      {open && (
        <div className={`dd-menu align-${align}`} role="listbox" id={listId}>
          {showSearch && (
            <div className="dd-search">
              <Icon n="search" size={14} sw={2} />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search…"
                aria-label="Filter options"
              />
            </div>
          )}
          <div className="dd-list">
            {filtered.length ? (
              filtered.map((o) => {
                const active = String(o.value) === String(value)
                return (
                  <button
                    key={String(o.value)}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`dd-opt ${active ? 'on' : ''}`}
                    onClick={() => pick(o.value)}
                  >
                    <span className="dd-opt-dot" aria-hidden="true" />
                    <span className="dd-opt-lbl">{o.label}</span>
                    {active && <span className="dd-opt-chk"><Icon n="check" size={14} sw={2.6} /></span>}
                  </button>
                )
              })
            ) : (
              <div className="dd-empty">No matches</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
