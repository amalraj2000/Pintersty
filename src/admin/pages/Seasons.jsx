import { useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { SEASONS, DEFAULT_DATES, seasonMode, seasonRange } from '../../data/season.js'

// Festival decorations on the storefront logo. Saved as settings.seasons = { xmas: 'auto' | 'on' | 'off', ... } (missing = auto).
const MODES = [['auto', 'Auto'], ['on', 'Always on'], ['off', 'Off']]
function Seg({ value, onChange, disabled, label, noOn }) {
  return (
    <div className="seg3" role="radiogroup" aria-label={label}>
      {MODES.filter(([k]) => !(noOn && k === 'on')).map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={value === k} disabled={disabled} className={`${value === k ? 'on ' : ''}m-${k}`} onClick={() => value !== k && onChange(k)}>{t}</button>)}
    </div>
  )
}
export default function Seasons() {
  const { settings, saveSeasons, notify } = useAdmin()
  const [busy] = useState(false) // saving is instant on screen now, so nothing is locked while it saves
  const cur = settings?.seasons || {}
  const dates = settings?.seasonDates || {}
  const save = async (next, msg, nd = dates) => {
    const err = await saveSeasons(next, nd)
    if (!err) notify(msg) // (on an error the store already shows the message and reloads the saved values)
  }
  const word = { auto: 'set to automatic dates', on: 'turned on (always)', off: 'turned off' }
  // only one season can be "Always on": switching one on switches any other manual one off
  const one = (k, v, name) => {
    const next = { ...cur, [k]: v }
    const dropped = []
    if (v === 'on') for (const [o, oname] of SEASONS) if (o !== k && seasonMode(cur, o) === 'on') { next[o] = 'off'; dropped.push(oname) }
    save(next, `${name} ${word[v]}${dropped.length ? ` (${dropped.join(', ')} turned off)` : ''}`)
  }
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const setDate = (k, part, md, name) => {
    const r = seasonRange(dates, k) || ['02-08', '03-12']
    const next = { from: r[0], to: r[1], [part]: md }
    save(cur, `${name} dates saved`, { ...dates, [k]: next })
  }
  const resetDates = (k, name) => { const { [k]: _x, ...rest } = dates; save(cur, `${name} dates reset`, rest) }
  const modes = SEASONS.map(([k]) => seasonMode(cur, k))
  const allVal = modes.every((m) => m === modes[0]) ? modes[0] : ''
  const all = (v) => save(Object.fromEntries(SEASONS.map(([k]) => [k, v])), `All seasons ${word[v]}`)
  return (
    <div className="tm-shell">
      <div className="mod-head">
        <div className="mod-head-txt">
          <h1>Seasons</h1>
          <p>Festival decorations on the logo. <b>Auto</b> shows it on its own dates every year. <b>Always on</b> shows it every day and overrides the dates. <b>Off</b> hides it.</p>
        </div>
      </div>
      <div className="card" style={{ padding: 0 }}>
        <div className="season-row season-all">
          <div><b>All seasons</b><small>Set every festival at once</small></div>
          <Seg value={allVal} onChange={all} disabled={busy} label="All seasons" noOn />
        </div>
        {SEASONS.map(([k, name], i) => {
          const r = seasonRange(dates, k)
          const custom = !!dates[k] && r && (!DEFAULT_DATES[k] || r[0] !== DEFAULT_DATES[k][0] || r[1] !== DEFAULT_DATES[k][1])
          const Pick = ({ part, md }) => {
            const [mo, dy] = md ? md.split('-').map(Number) : ['', '']
            const set = (m, d) => m && d && setDate(k, part, String(m).padStart(2, '0') + '-' + String(Math.min(d, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1])).padStart(2, '0'), name)
            return (
              <span className="dpick">
                <select aria-label={`${name} ${part} day`} value={dy} disabled={busy} onChange={(e) => set(mo || 1, Number(e.target.value))}>{!dy && <option value="">Day</option>}{Array.from({ length: 31 }, (_, n) => <option key={n} value={n + 1}>{n + 1}</option>)}</select>
                <select aria-label={`${name} ${part} month`} value={mo} disabled={busy} onChange={(e) => set(Number(e.target.value), dy || 1)}>{!mo && <option value="">Month</option>}{MON.map((m, n) => <option key={m} value={n + 1}>{m}</option>)}</select>
              </span>
            )
          }
          return (
            <div className="season-row season-edit" key={k}>
              <div><b>{name}</b><small>{modes[i] === 'on' ? 'Showing now (manual)' : r ? 'Shows on these dates every year' : 'Automatic: follows the Islamic calendar (type dates to override)'}</small>
                <span className="season-dates"><Pick part="from" md={r?.[0]} /><i>to</i><Pick part="to" md={r?.[1]} />{(custom || (k === 'ramzan' && dates[k])) && <button type="button" className="lnk-btn" disabled={busy} onClick={() => resetDates(k, name)}>Reset</button>}</span>
              </div>
              <Seg value={modes[i]} onChange={(v) => one(k, v, name)} disabled={busy} label={name} />
            </div>
          )
        })}
      </div>
      <p className="muted" style={{ margin: '12px 4px', fontSize: 13 }}>Only one season can be <b>Always on</b> at a time (the logo has room for one decoration). Turning one on switches the other off.</p>
    </div>
  )
}
