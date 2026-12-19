import { useEffect, useRef, useState } from 'react'

export function PageLoader({ full = false }) {
  return (
    <div className={`pg-loader ${full ? 'full' : ''}`} role="status" aria-live="polite" aria-label="Loading">
      <span className="pg-loader-spin" aria-hidden="true" />
    </div>
  )
}

export function LazyImage({
  src,
  alt = '',
  className = '',
  eager = false,
  onError,
  ...rest
}) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const imgRef = useRef(null)

  useEffect(() => {
    setLoaded(false)
    setFailed(false)
  }, [src])

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true)
    }
  }, [src])

  if (!src || failed) return null

  return (
    <span className="lazy-img-wrap">
      {!loaded && <span className="skel img-skel" aria-hidden="true" />}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        className={`${className} lazy-img ${loaded ? 'loaded' : ''}`.trim()}
        loading={eager ? 'eager' : 'lazy'}
        fetchpriority={eager ? 'high' : 'auto'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={(e) => {
          setFailed(true)
          onError?.(e)
        }}
        {...rest}
      />
    </span>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="fcard skel-card" aria-hidden="true">
      <div className="skel skel-media" />
      <div className="fc-info">
        <div className="skel skel-line w80" />
        <div className="skel skel-line w55" />
        <div className="skel skel-price" />
        <div className="skel skel-btn" />
      </div>
    </div>
  )
}

export function ProductGridSkeleton({ count = 5, cls = 'fgrid2' }) {
  return (
    <div className={cls} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  )
}

export function HeroSkeleton() {
  return (
    <section className="hero2" aria-hidden="true">
      <div className="container">
        <div className="skel skel-hero" />
      </div>
    </section>
  )
}

export function SectionSkeleton({ height = 280, cards = 5 }) {
  return (
    <section className="container sec" aria-hidden="true">
      <div className="skel-head">
        <div className="skel skel-title" />
        <div className="skel skel-pill" />
      </div>
      {cards > 0 ? (
        <ProductGridSkeleton count={cards} />
      ) : (
        <div className="skel skel-banner" style={{ minHeight: height }} />
      )}
    </section>
  )
}

export function LazySection({ children, height = 280, cards = 0 }) {
  const [visible, setVisible] = useState(false)
  const hostRef = useRef(null)

  useEffect(() => {
    if (visible) return
    const el = hostRef.current
    const idle = typeof window.requestIdleCallback === 'function'
      ? window.requestIdleCallback(() => setVisible(true), { timeout: 260 })
      : setTimeout(() => setVisible(true), 160)

    let io
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setVisible(true)
            io.disconnect()
          }
        },
        { rootMargin: '900px 0px' }
      )
      io.observe(el)
    } else {
      setVisible(true)
    }

    return () => {
      io?.disconnect()
      if (typeof window.cancelIdleCallback === 'function' && typeof idle === 'number') {
        window.cancelIdleCallback(idle)
      } else {
        clearTimeout(idle)
      }
    }
  }, [visible])

  if (visible) return children
  return (
    <div ref={hostRef}>
      <SectionSkeleton height={height} cards={cards} />
    </div>
  )
}

export function PageSkeleton({ variant = 'generic' }) {
  if (variant === 'home') {
    return (
      <div className="skel-page" aria-busy="true" aria-label="Loading storefront">
        <HeroSkeleton />
        <section className="container featured">
          <div className="skel-chips">
            {[74, 128, 118, 134, 112, 120].map((w, i) => (
              <span key={i} className="skel skel-chip" style={{ width: w }} />
            ))}
          </div>
          <div className="skel-head">
            <div className="skel skel-title" />
            <div className="skel skel-pill" />
          </div>
          <ProductGridSkeleton count={5} />
        </section>
      </div>
    )
  }

  if (variant === 'collection') {
    return (
      <div className="container section skel-page" aria-busy="true" aria-label="Loading collection">
        <div className="skel-center">
          <div className="skel skel-title lg" />
          <div className="skel skel-line w55" />
        </div>
        <div className="skel-head" style={{ marginTop: 28 }}>
          <div className="skel skel-pill" />
          <div className="skel skel-pill" style={{ width: 150 }} />
        </div>
        <ProductGridSkeleton count={8} cls="pgrid" />
      </div>
    )
  }

  if (variant === 'product') {
    return (
      <div className="container pdp skel-page" aria-busy="true" aria-label="Loading product">
        <div className="skel skel-pdp-img" />
        <div className="skel-pdp-info">
          <div className="skel skel-title lg" />
          <div className="skel skel-price" style={{ width: 160, height: 28 }} />
          <div className="skel skel-line w80" />
          <div className="skel skel-line w55" />
          <div className="skel skel-btn" style={{ height: 52, marginTop: 12 }} />
          <div className="skel skel-btn" style={{ height: 52 }} />
        </div>
      </div>
    )
  }

  return <PageLoader />
}
