export const HEB_MONTHS = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר']
export const HEB_MONTHS_SHORT = ['ינו׳','פבר׳','מרץ','אפר׳','מאי','יוני','יולי','אוג׳','ספט׳','אוק׳','נוב׳','דצמ׳']

const nf0 = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 0 })
const nf2 = new Intl.NumberFormat('he-IL', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

export const fmt = (n, decimals = false) => `${n < 0 ? '-' : ''}₪${(decimals ? nf2 : nf0).format(Math.abs(Math.round((n || 0) * 100) / 100))}`
export const fmtSigned = (n) => `${n > 0 ? '+' : n < 0 ? '-' : ''}₪${nf0.format(Math.abs(Math.round(n || 0)))}`
export const fmtShort = (n) => {
  const a = Math.abs(n)
  const s = n < 0 ? '-' : ''
  if (a >= 1000000) return `${s}₪${(a / 1000000).toFixed(1)}M`
  if (a >= 1000) return `${s}₪${(a / 1000).toFixed(a >= 10000 ? 0 : 1)}K`
  return `${s}₪${Math.round(a)}`
}
export const pct = (n, d = 0) => `${(n || 0).toFixed(d)}%`

export const pad = (n) => String(n).padStart(2, '0')
export const monthKey = (d) => {
  if (typeof d === 'string') return d.slice(0, 7)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}
export const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
export const currentMonth = () => monthKey(new Date())
export const addMonths = (mk, delta) => {
  const [y, m] = mk.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return monthKey(d)
}
export const monthsBetween = (a, b) => { // inclusive list a..b
  const out = []; let k = a; let guard = 0
  while (k <= b && guard++ < 600) { out.push(k); k = addMonths(k, 1) }
  return out
}
export const monthDiff = (a, b) => { const [y1, m1] = a.split('-').map(Number); const [y2, m2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1) }
export const monthLabel = (mk) => { const [y, m] = mk.split('-').map(Number); return `${HEB_MONTHS[m - 1]} ${y}` }
export const monthShort = (mk) => { const [y, m] = mk.split('-').map(Number); return `${HEB_MONTHS_SHORT[m - 1]} ${String(y).slice(2)}` }
export const daysInMonth = (mk) => { const [y, m] = mk.split('-').map(Number); return new Date(y, m, 0).getDate() }
export const fmtDate = (iso) => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y.slice(2)}` }
export const daysUntil = (iso) => {
  if (!iso) return null
  const t = new Date(); t.setHours(0, 0, 0, 0)
  const d = new Date(iso + 'T00:00:00')
  return Math.round((d - t) / 86400000)
}
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)

export const METHODS = {
  credit: { label: 'אשראי', emoji: '💳' },
  transfer: { label: 'העברה בנקאית', emoji: '🏦' },
  standing: { label: 'הוראת קבע', emoji: '🔁' },
  cash: { label: 'מזומן', emoji: '💵' },
  bit: { label: 'ביט / פייבוקס', emoji: '📱' },
  check: { label: 'צ׳ק', emoji: '🧾' },
}
