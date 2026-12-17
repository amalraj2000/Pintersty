import { useState } from 'react'
import { useAdmin } from '../adminStore.jsx'
import { Field, PageHead, Switch } from '../ui.jsx'

export default function Settings() {
  const { settings, saveSettings, notify } = useAdmin()
  const [s, setS] = useState(settings)
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value })
  const save = (e) => { e.preventDefault(); saveSettings({ ...s, freeShip: +s.freeShip, shipFee: +s.shipFee }); notify('Settings saved. The storefront is updated.') }
  return (
    <>
      <PageHead title="Site settings" sub="Changes apply to the storefront straight away." />
      <form onSubmit={save} className="set-grid">
        <div className="card aform"><h3 className="span">Store details</h3>
          <Field label="Store name"><input value={s.storeName} onChange={set('storeName')} /></Field>
          <Field label="Tagline"><input value={s.tagline} onChange={set('tagline')} /></Field>
          <Field label="Contact email"><input type="email" value={s.email} onChange={set('email')} /></Field>
          <Field label="Phone"><input value={s.phone} onChange={set('phone')} /></Field>
          <Field label="WhatsApp number" hint="With country code, e.g. 919876543210 (used by the chat button)" span><input value={s.whatsapp} onChange={set('whatsapp')} /></Field>
          <Field label="Address" span><textarea rows={2} value={s.address} onChange={set('address')} /></Field>
        </div>
        <div className="card aform"><h3 className="span">Shipping & payments</h3>
          <Field label="Free shipping above (₹)"><input type="number" min="0" value={s.freeShip} onChange={set('freeShip')} /></Field>
          <Field label="Shipping fee below that (₹)"><input type="number" min="0" value={s.shipFee} onChange={set('shipFee')} /></Field>
          <div className="af span row2"><span>Cash on delivery</span><Switch on={s.codEnabled} onChange={(v) => setS({ ...s, codEnabled: v })} label="COD" /></div>
        </div>
        <div className="card aform"><h3 className="span">Storefront</h3>
          <div className="af span row2"><span>Show announcement bar</span><Switch on={s.announcementOn} onChange={(v) => setS({ ...s, announcementOn: v })} label="Announcement" /></div>
          <Field label="Announcement text" span><input value={s.promoText} onChange={set('promoText')} /></Field>
          <Field label="Default colour theme"><select value={s.defaultTheme} onChange={set('defaultTheme')}><option value="berry">Blossom Berry Pink</option><option value="orchid">Orchid Lilac</option><option value="matcha">Matcha Green</option><option value="butter">Butter Honey</option><option value="ocean">Ocean Sky Blue</option></select></Field>
          <div className="af row2"><span>Maintenance mode</span><Switch on={s.maintenance} onChange={(v) => setS({ ...s, maintenance: v })} label="Maintenance" /></div>
        </div>
        <div className="card aform"><h3 className="span">Social links</h3>
          <Field label="Instagram" span><input value={s.instagram} onChange={set('instagram')} placeholder="https://instagram.com/…" /></Field>
          <Field label="Pinterest" span><input value={s.pinterest} onChange={set('pinterest')} /></Field>
          <Field label="YouTube" span><input value={s.youtube} onChange={set('youtube')} /></Field>
        </div>
        <div className="set-save"><button className="abtn big">Save settings</button></div>
      </form>
    </>
  )
}
