import { forwardRef, useEffect, useRef } from 'react'

// YouTube iframe that loops by itself. (YouTube's own loop needs a playlist, and that adds the previous / next / pause buttons we do not want.)
const YtFrame = forwardRef(function YtFrame(props, outer) {
  const r = useRef(null)
  const setRef = (el) => { r.current = el; if (typeof outer === 'function') outer(el); else if (outer) outer.current = el }
  useEffect(() => {
    const f = r.current
    if (!f) return
    const send = (func, args = []) => f.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*')
    const hello = () => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*')
    let dur = 0
    const on = (e) => {
      if (e.source !== f.contentWindow) return
      let d; try { d = JSON.parse(e.data) } catch { return }
      if (d?.event === 'onStateChange' && d.info === 0) { send('seekTo', [0, true]); send('playVideo') }
      // jump back just BEFORE the end, so YouTube never reaches its "ended" screen (that is when its replay / pause buttons pop up)
      const t = d?.info?.currentTime
      if (typeof d?.info?.duration === 'number' && d.info.duration > 0) dur = d.info.duration // YouTube sends the length once, then only the time
      if (d?.event === 'infoDelivery' && typeof t === 'number' && dur > 2 && dur - t < 0.7) { send('seekTo', [0, true]); send('playVideo') }
    }
    window.addEventListener('message', on)
    f.addEventListener('load', hello)
    hello()
    return () => { window.removeEventListener('message', on); f.removeEventListener('load', hello) }
  }, [props.src])
  return <iframe ref={setRef} {...props} />
})
export default YtFrame
