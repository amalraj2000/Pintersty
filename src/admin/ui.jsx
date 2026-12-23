import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { productImg } from '../data/images.js'

export const fmt = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
export const fdate = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

// menu / UI icons: real line icons (the glyph map below is only a fallback for names without one)
const ICO = { dashboard: 'dashboard', orders: 'orders', customers: 'users', products: 'box', categories: 'layers', reviews: 'star', blog: 'blog', subscribers: 'mail', admins: 'users', settings: 'settings', profile: 'user', menu: 'menu', lock: 'lock', close: 'close', check: 'check', edit: 'edit', trash: 'trash', view: 'eye', ban: 'ban', revenue: 'rupee', coupons: 'tag', transactions: 'rupee' }
export function Ico({ n, size = 18 }) {
  if (ICO[n]) return <Svg n={ICO[n]} size={size} sw={1.8} />
  return <span aria-hidden="true" style={{ display: 'inline-grid', placeItems: 'center', width: size, height: size, fontSize: size * 0.9, lineHeight: 1 }}>•</span>
}

export function Svg({ n, size = 16, sw = 1.9, className = '' }) {
  const paths = {
    dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
    orders: <><path d="M9 3h6a1 1 0 0 1 1 1v1H8V4a1 1 0 0 1 1-1z" /><path d="M8 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><path d="M9 12h6M9 16h4" /></>,
    layers: <><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></>,
    settings: <><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>,
    user: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></>,
    menu: <><line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" /></>,
    lock: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
    upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></>,
    plus: <><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>,
    trash: <><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>,
    blog: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><polyline points="14 3 14 8 19 8" /><line x1="9" y1="13" x2="15" y2="13" /><line x1="9" y1="17" x2="13" y2="17" /></>,
    edit: <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></>,
    copy: <><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
    up: <polyline points="18 15 12 9 6 15" />,
    down: <polyline points="6 9 12 15 18 9" />,
    chevD: <polyline points="6 9 12 15 18 9" />,
    reset: <><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></>,
    check: <polyline points="20 6 9 17 4 12" />,
    close: <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>,
    ban: <><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></>,
    search: <><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>,
    users: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
    external: <><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></>,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
    store: <><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></>,
    truck: <><rect x="1" y="3" width="15" height="13" /><polygon points="16 8 20 8 23 11 23 16 16 16 16 8" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></>,
    share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" /></>,
    arrowRight: <><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>,
    eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
    star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />,
    starFill: <polygon fill="currentColor" stroke="currentColor" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></>,
    left: <polyline points="15 18 9 12 15 6" />,
    right: <polyline points="9 18 15 12 9 6" />,
    tag: <><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.2" /></>,
    rupee: <><path d="M6 3h12" /><path d="M6 8h12" /><path d="M6 13l8.5 8" /><path d="M6 13h3a4.5 4.5 0 0 0 0-9" /></>,
    box: <><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /></>,
    bag: <><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></>,
    alert: <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>,
    trending: <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></>,
    clock: <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>,
    msg: <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />,
  }
  return (
    <svg
      className={`adm-svg ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[n] || null}
    </svg>
  )
}

/* Sleek, rock-solid portal-rendered custom dropdown for the entire admin panel */
const SELECT_OPEN_EVENT = 'pinterstey:adm-select-open'

export function AdmSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select…',
  ariaLabel,
  searchable,
  disabled = false,
  compact = false,
  tone = '',
  className = '',
  fullWidth = false,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [coords, setCoords] = useState(null)
  const [hi, setHi] = useState(-1)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const searchRef = useRef(null)
  const listRef = useRef(null)
  const listId = useId()

  const normalized = useMemo(
    () =>
      (Array.isArray(options) ? options : [])
        .filter((o) => o !== null && o !== undefined)
        .map((o) => {
          if (Array.isArray(o)) return { value: o[0], label: String(o[1] ?? o[0] ?? '') }
          if (typeof o === 'object') {
            return {
              ...o,
              value: o.value ?? '',
              label: String(o.label ?? o.value ?? ''),
            }
          }
          return { value: o, label: String(o) }
        }),
    [options]
  )

  const valueKey = value == null ? '' : String(value)
  const current = normalized.find((o) => String(o.value) === valueKey)
  const showSearch = searchable ?? normalized.length > 7

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return normalized
    return normalized.filter((o) =>
      `${o.label} ${o.hint || ''}`.toLowerCase().includes(q)
    )
  }, [normalized, query])

  const measure = useCallback(() => {
    const el = triggerRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    const vw = window.innerWidth || document.documentElement.clientWidth || 1024
    const vh = window.innerHeight || document.documentElement.clientHeight || 768
    const pad = 10
    const gap = 6
    const maxMenuH = 320
    const searchH = showSearch ? 46 : 0
    const minMenuW = compact ? 180 : 220
    const width = Math.min(Math.max(rect.width, minMenuW), Math.max(160, vw - pad * 2))
    const desiredH = Math.min(maxMenuH, searchH + Math.max(1, filtered.length) * 42 + 16)
    const spaceBelow = Math.max(0, vh - rect.bottom - pad - gap)
    const spaceAbove = Math.max(0, rect.top - pad - gap)
    const openUp = spaceBelow < Math.min(desiredH, 200) && spaceAbove > spaceBelow
    let left = rect.left
    if (left + width > vw - pad) left = vw - width - pad
    if (left < pad) left = pad
    const available = openUp ? spaceAbove : spaceBelow
    const maxHeight = Math.max(96, Math.min(maxMenuH, available || maxMenuH))
    const listMaxHeight = Math.max(56, maxHeight - searchH - 2)
    return {
      top: openUp ? undefined : Math.min(Math.max(pad, Math.round(rect.bottom + gap)), Math.max(pad, Math.round(vh - maxHeight - pad))),
      bottom: openUp ? Math.min(Math.max(pad, Math.round(vh - rect.top + gap)), Math.max(pad, Math.round(vh - maxHeight - pad))) : undefined,
      left: Math.round(left),
      width: Math.round(width),
      maxHeight: Math.round(maxHeight),
      listMaxHeight: Math.round(listMaxHeight),
    }
  }, [compact, showSearch, filtered.length])

  const closeMenu = useCallback(() => {
    setOpen(false)
    setQuery('')
    setHi(-1)
  }, [])

  const openMenu = useCallback(() => {
    if (disabled) return
    const nextCoords = measure()
    if (nextCoords) setCoords(nextCoords)
    const idx = filtered.findIndex((o) => String(o.value) === valueKey)
    setHi(idx >= 0 ? idx : filtered.length ? 0 : -1)
    setOpen(true)
    try {
      window.dispatchEvent(new CustomEvent(SELECT_OPEN_EVENT, { detail: listId }))
    } catch {
      // ignore if CustomEvent is unavailable
    }
  }, [disabled, measure, filtered, valueKey, listId])

  useLayoutEffect(() => {
    if (!open) return
    const nextCoords = measure()
    if (nextCoords) setCoords(nextCoords)
  }, [open, measure, filtered.length])

  useEffect(() => {
    if (!open) return

    // Only auto-focus search on fine-pointer desktop devices so mobile keyboards don't hijack the menu
    let clearFocusRaf = null
    if (showSearch && window.matchMedia?.('(pointer: fine)').matches) {
      const raf = requestAnimationFrame(() => {
        try {
          searchRef.current?.focus({ preventScroll: true })
        } catch {
          searchRef.current?.focus()
        }
      })
      clearFocusRaf = () => cancelAnimationFrame(raf)
    }

    const onOtherOpen = (e) => {
      if (e?.detail !== listId) closeMenu()
    }
    const onPointerDown = (e) => {
      const path = typeof e.composedPath === 'function' ? e.composedPath() : []
      const target = e.target
      const inTrigger = triggerRef.current && (triggerRef.current.contains(target) || path.includes(triggerRef.current))
      const inMenu = menuRef.current && (menuRef.current.contains(target) || path.includes(menuRef.current))
      if (inTrigger || inMenu) return
      closeMenu()
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeMenu()
        triggerRef.current?.focus()
      }
    }
    const onReflow = (e) => {
      // Ignore scrolling inside the dropdown's own option list
      if (e?.type === 'scroll' && menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return
      const el = triggerRef.current
      if (!el) return closeMenu()
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight || document.documentElement.clientHeight || 768
      const typingInSearch = searchRef.current && document.activeElement === searchRef.current
      if (e?.type === 'scroll' && !typingInSearch && (rect.bottom < 0 || rect.top > vh)) {
        closeMenu()
        return
      }
      const next = measure()
      if (next) {
        setCoords((prev) =>
          prev &&
          prev.top === next.top &&
          prev.bottom === next.bottom &&
          prev.left === next.left &&
          prev.width === next.width &&
          prev.maxHeight === next.maxHeight &&
          prev.listMaxHeight === next.listMaxHeight
            ? prev
            : next
        )
      }
    }

    window.addEventListener(SELECT_OPEN_EVENT, onOtherOpen)
    document.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onReflow)
    window.addEventListener('scroll', onReflow, true)
    return () => {
      clearFocusRaf?.()
      window.removeEventListener(SELECT_OPEN_EVENT, onOtherOpen)
      document.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onReflow)
      window.removeEventListener('scroll', onReflow, true)
    }
  }, [open, listId, showSearch, closeMenu, measure])

  useEffect(() => {
    if (!open || hi < 0 || !listRef.current) return
    const item = listRef.current.querySelector(`[data-ads-idx="${hi}"]`)
    item?.scrollIntoView?.({ block: 'nearest' })
  }, [open, hi])

  const pick = useCallback((val) => {
    onChange?.(val)
    closeMenu()
    try {
      triggerRef.current?.focus({ preventScroll: true })
    } catch {
      triggerRef.current?.focus()
    }
  }, [onChange, closeMenu])

  const handleKeyNav = (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        e.stopPropagation()
        openMenu()
      }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHi((i) => (filtered.length ? (i + 1) % filtered.length : -1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHi((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : -1))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setHi(filtered.length ? 0 : -1)
    } else if (e.key === 'End') {
      e.preventDefault()
      setHi(filtered.length ? filtered.length - 1 : -1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (hi >= 0 && filtered[hi]) pick(filtered[hi].value)
    } else if (e.key === 'Tab') {
      closeMenu()
    }
  }

  return (
    <div className={`ads${compact ? ' compact' : ''}${fullWidth ? ' full' : ''}${open ? ' open' : ''}${tone ? ` tone-${tone}` : ''} ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        className="ads-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel || placeholder}
        onKeyDown={handleKeyNav}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (disabled) return
          if (open) closeMenu()
          else openMenu()
        }}
      >
        <span className="ads-val">
          {current?.swatch && (
            <span className="ads-swatch" style={{ background: current.swatch }} aria-hidden="true" />
          )}
          <span className={current ? 'ads-lbl' : 'ads-ph'}>
            {current ? current.label : placeholder}
          </span>
        </span>
        <Svg n="chevD" size={14} sw={2.2} className="ads-chev" />
      </button>

      {open && coords && createPortal(
        <div
          ref={menuRef}
          id={listId}
          role="listbox"
          className="ads-menu"
          style={{
            position: 'fixed',
            zIndex: 10000,
            display: 'block',
            visibility: 'visible',
            opacity: 1,
            backgroundColor: '#ffffff',
            color: '#342b31',
            boxSizing: 'border-box',
            top: coords.top,
            bottom: coords.bottom,
            left: coords.left,
            width: coords.width,
            maxHeight: coords.maxHeight,
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={handleKeyNav}
        >
          {showSearch && (
            <div className="ads-search">
              <Svg n="search" size={14} />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setHi(0)
                }}
                placeholder="Search options…"
                aria-label="Filter dropdown options"
              />
              {query && (
                <button
                  type="button"
                  className="ads-search-clear"
                  aria-label="Clear search"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setQuery('')
                    setHi(0)
                    searchRef.current?.focus({ preventScroll: true })
                  }}
                >
                  <Svg n="close" size={12} />
                </button>
              )}
            </div>
          )}
          <div ref={listRef} className="ads-list" style={{ maxHeight: coords.listMaxHeight }}>
            {filtered.length ? (
              filtered.map((o, idx) => {
                const selected = String(o.value) === valueKey
                const active = idx === hi
                return (
                  <button
                    key={`${idx}-${String(o.value)}`}
                    data-ads-idx={idx}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`ads-opt${selected ? ' on' : ''}${active ? ' hi' : ''}`}
                    onMouseEnter={() => setHi(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                    }}
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      pick(o.value)
                    }}
                  >
                    <span className="ads-opt-main">
                      {o.swatch && (
                        <span className="ads-swatch" style={{ background: o.swatch }} aria-hidden="true" />
                      )}
                      <span className="ads-opt-text">
                        <b>{o.label}</b>
                        {o.hint && <small>{o.hint}</small>}
                      </span>
                    </span>
                    {selected && <Svg n="check" size={14} sw={2.4} className="ads-chk" />}
                  </button>
                )
              })
            ) : (
              <div className="ads-empty">No matching options</div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

export function Badge({ s, children }) {
  return <span className={`badge ${String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{children || s}</span>
}

export function Field({ label, hint, span, error, children }) {
  return <div className={`af${span ? ' span' : ''}${error ? ' err' : ''}`}><span>{label}</span>{children}{error ? <span className="ferr">{error}</span> : hint && <small>{hint}</small>}</div>
}

export function Switch({ on, onChange, label = 'Toggle', disabled = false }) {
  return <button type="button" role="switch" aria-checked={!!on} aria-label={label} disabled={disabled} className={`switch ${on ? 'on' : ''}`} onClick={() => !disabled && onChange(!on)}><i /></button>
}

export function IconBtn({ children, title, danger, busy = false, ...props }) {
  return (
    <button
      type="button"
      className={`icon-btn${danger ? ' danger' : ''}`}
      data-tip={title}
      aria-label={title}
      aria-busy={busy}
      disabled={busy || props.disabled}
      {...props}
    >
      {busy ? <span className="btn-spin" aria-hidden="true" /> : children}
    </button>
  )
}

export function Thumb({ p }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const photos = useMemo(() => {
    const raw = Array.isArray(p?.images) ? p.images.filter(Boolean) : []
    const list = []
    if (p?.image) list.push(p.image)
    raw.forEach((src) => {
      if (!list.includes(src)) list.push(src)
    })
    if (!list.length) {
      const def = productImg(p)
      if (def) list.push(def)
    }
    return list
  }, [p])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'ArrowRight' && photos.length > 1) setActive((i) => (i + 1) % photos.length)
      if (e.key === 'ArrowLeft' && photos.length > 1) setActive((i) => (i - 1 + photos.length) % photos.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, photos.length])

  if (!photos.length) return <span className="thumb-placeholder" aria-label="No image">—</span>

  const showOpen = (idx = 0) => {
    setActive(idx)
    setOpen(true)
  }

  return (
    <>
      <div className="thumb-strip">
        <button type="button" className="thumb-button" onClick={() => showOpen(0)} aria-label={`Preview ${p.name}`}>
          <img className="thumb" src={photos[0]} alt={p.name} loading="lazy" referrerPolicy="no-referrer" />
        </button>
      </div>

      {open && createPortal(
        <div className="lightbox" role="presentation" onClick={() => setOpen(false)}>
          <button type="button" className="lb-close" aria-label="Close image preview" onClick={() => setOpen(false)}>
            <Svg n="close" size={20} />
          </button>
          <div className="lb-stage" onClick={(e) => e.stopPropagation()}>
            {photos.length > 1 && (
              <button type="button" className="lb-nav prev" aria-label="Previous photo" onClick={() => setActive((i) => (i - 1 + photos.length) % photos.length)}>
                <Svg n="left" size={20} />
              </button>
            )}
            <img src={photos[active]} alt={`${p.name} photo ${active + 1}`} referrerPolicy="no-referrer" />
            {photos.length > 1 && (
              <button type="button" className="lb-nav next" aria-label="Next photo" onClick={() => setActive((i) => (i + 1) % photos.length)}>
                <Svg n="right" size={20} />
              </button>
            )}
          </div>
          {photos.length > 1 && (
            <div className="lb-foot" onClick={(e) => e.stopPropagation()}>
              <span className="lb-count">{active + 1} / {photos.length}</span>
              <div className="lb-thumbs">
                {photos.map((src, i) => (
                  <button
                    key={`${i}-${src.length}-${src.slice(-12)}`}
                    type="button"
                    className={`lb-thumb${i === active ? ' on' : ''}`}
                    onClick={() => setActive(i)}
                    aria-label={`View photo ${i + 1}`}
                  >
                    <img src={src} alt={`${p.name} thumbnail ${i + 1}`} referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>,
        document.body
      )}
    </>
  )
}

export function ImageThumb({ src, alt = 'Image preview' }) {
  const [open, setOpen] = useState(false)
  if (!src) return <span className="thumb-placeholder" aria-label="No image">—</span>
  return (
    <>
      <button type="button" className="thumb-button" onClick={() => setOpen(true)} aria-label={`Preview ${alt}`}>
        <img className="thumb" src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" />
      </button>
      {open && createPortal(
        <div className="lightbox" role="presentation" onClick={() => setOpen(false)}>
          <button type="button" className="lb-close" aria-label="Close image preview" onClick={() => setOpen(false)}>
            <Svg n="close" size={20} />
          </button>
          <img src={src} alt={alt} referrerPolicy="no-referrer" onClick={(e) => e.stopPropagation()} />
        </div>,
        document.body
      )}
    </>
  )
}

export function Modal({ title, subtitle, onClose, wide, flush = false, children }) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape' && !document.querySelector('.ads-menu')) onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])
  return createPortal(
    <div className="adm-modal" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.() }}>
      <section className={`adm-modal-box${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="adm-modal-head">
          <div className="adm-modal-head-txt">
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Svg n="close" size={16} /></button>
        </header>
        <div className={`adm-modal-body${flush ? ' flush' : ''}`}>
          {children}
        </div>
      </section>
    </div>,
    document.body
  )
}

export function ConfirmModal({
  title = 'Confirm deletion',
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  busyLabel = 'Deleting…',
  onCancel,
  onConfirm,
  busy = false,
}) {
  return (
    <Modal title={title} onClose={() => !busy && onCancel?.()}>
      <div className="confirm-body">
        <p>{message}</p>
        <div className="aform-act">
          <button type="button" className="abtn ghost" disabled={busy} onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className="abtn danger-btn" aria-busy={busy} disabled={busy} onClick={onConfirm}>
            {busy ? <><span className="btn-spin" aria-hidden="true" /> {busyLabel}</> : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// numbered pagination: Previous · 1 … 4 5 [6] 7 8 … 205 · Next, plus a "go to page" box when there are many pages
function pageList(cur, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i)
  const set = new Set([0, pages - 1, cur - 1, cur, cur + 1])
  if (cur < 3) [1, 2, 3].forEach((n) => set.add(n))
  if (cur > pages - 4) [pages - 2, pages - 3, pages - 4].forEach((n) => set.add(n))
  const arr = [...set].filter((n) => n >= 0 && n < pages).sort((x, y) => x - y)
  const out = []
  arr.forEach((n, i) => { if (i && n - arr[i - 1] > 1) out.push('…' + n); out.push(n) })
  return out
}
export function Pager({ total, page, pages, pageSize, onPage }) {
  const [jump, setJump] = useState('')
  const from = page * pageSize + 1, to = Math.min(total, (page + 1) * pageSize)
  const go = () => { const n = Math.floor(Number(jump)); if (n >= 1 && n <= pages) onPage(n - 1); setJump('') }
  return (
    <nav className="table-paging" aria-label="Pagination">
      <span className="tp-info">{from}–{to} of {total.toLocaleString('en-IN')}</span>
      <div className="tp-nums">
        <button type="button" className="tp-btn tp-arrow" disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page">‹</button>
        {pageList(page, pages).map((n) => typeof n === 'string'
          ? <span key={n} className="tp-dots">…</span>
          : <button key={n} type="button" className={`tp-btn${n === page ? ' on' : ''}`} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{n + 1}</button>)}
        <button type="button" className="tp-btn tp-arrow" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">›</button>
      </div>
      {pages > 7 && <label className="tp-go">Go to<input type="number" min="1" max={pages} value={jump} placeholder={String(page + 1)} onChange={(e) => setJump(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} /></label>}
    </nav>
  )
}

export function DataTable({ rows = [], columns = [], pageSize = 10, searchText, filters = [], empty = 'No records found.', rowKey }) {
  const [query, setQuery] = useState('')
  const [filterValues, setFilterValues] = useState({})
  const [page, setPage] = useState(0)
  const visible = useMemo(
    () =>
      rows.filter(
        (row) =>
          (!query || (searchText ? searchText(row) : Object.values(row).join(' ')).toLowerCase().includes(query.toLowerCase())) &&
          filters.every((f) => !filterValues[f.key] || String(f.get(row)) === String(filterValues[f.key]))
      ),
    [rows, query, filterValues, filters, searchText]
  )
  const pages = Math.max(1, Math.ceil(visible.length / pageSize))
  const current = Math.min(page, pages - 1)
  return <div className="table-wrap">
    {(searchText || filters.length > 0) && (
      <div className="table-tools">
        {searchText && (
          <input aria-label="Search" placeholder="Search…" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0) }} />
        )}
        {filters.map((f) => (
          <AdmSelect
            key={f.key}
            compact
            ariaLabel={f.label}
            value={filterValues[f.key] || ''}
            onChange={(val) => { setFilterValues((prev) => ({ ...prev, [f.key]: val })); setPage(0) }}
            options={[
              { value: '', label: f.label },
              ...f.options
                .filter((o) => o !== null && o !== undefined)
                .map((o) =>
                  typeof o === 'object' ? o : { value: String(o), label: String(o).charAt(0).toUpperCase() + String(o).slice(1) }
                ),
            ]}
          />
        ))}
      </div>
    )}
    <div className="table-scroll"><table><thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead><tbody>{visible.slice(current * pageSize, (current + 1) * pageSize).map((row, i) => <tr key={rowKey ? row[rowKey] : (row.id ?? row.slug ?? i)}>{columns.map((c) => <td key={c.key} className={c.cls || ''}>{c.render ? c.render(row) : c.key === 'name' && row.handle ? <Link to={`/products/${row.handle}`}>{row[c.key]}</Link> : row[c.key] ?? '—'}</td>)}</tr>)}</tbody></table></div>
    {!visible.length ? <p className="table-empty">{empty}</p> : <Pager total={visible.length} page={current} pages={pages} pageSize={pageSize} onPage={setPage} />}
  </div>
}


// ---- animated count-up number (keeps ₹, commas and "a/b" shapes; numbers count up from 0)
const NUM = /\d[\d,]*(?:\.\d+)?/g
export function CountUp({ value, ms = 800 }) {
  const text = String(value ?? '')
  const [out, setOut] = useState(text)
  useEffect(() => {
    if (!NUM.test(text) || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)) { NUM.lastIndex = 0; setOut(text); return }
    NUM.lastIndex = 0
    let raf, t0
    const step = (t) => {
      t0 ??= t
      const k = Math.min(1, (t - t0) / ms)
      const e = 1 - Math.pow(1 - k, 3)
      setOut(text.replace(NUM, (m) => {
        const dec = (m.split('.')[1] || '').length
        const n = parseFloat(m.replace(/,/g, '')) * e
        const v = dec ? n.toFixed(dec) : String(Math.round(n))
        return m.includes(',') ? Number(v).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v
      }))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [text, ms])
  return <>{out}</>
}

// ---- the one summary-tiles design used at the top of every admin module
export function Stats({ items, label, cols: colsProp }) {
  const cols = colsProp || (items.length > 6 ? 5 : Math.max(2, Math.min(4, items.length)))
  return (
    <div className="dm-tiles" style={{ '--cols': cols }} aria-label={label}>
      {items.map((t, i) => {
        const inner = (
          <>
            <small>{t.label}</small>
            <strong className="adm-num"><CountUp value={t.value} /></strong>
            {t.sub != null && t.sub !== '' && <em>{t.sub}</em>}
          </>
        )
        const cls = `dm-tile${t.hot ? ' hot' : ''}`
        const style = { animationDelay: `${i * 55}ms` }
        return t.to
          ? <Link to={t.to} key={t.label} className={cls} style={style}>{inner}</Link>
          : <div key={t.label} className={cls} style={style}>{inner}</div>
      })}
    </div>
  )
}

