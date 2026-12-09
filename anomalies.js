import { addMonths, currentMonth, monthKey, daysUntil } from './format'

const normName = (s) => (s || '').toLowerCase().replace(/[0-9#*\-_.,/\\]+/g, ' ').replace(/\s+/g, ' ').trim()
const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const dayDiff = (a, b) => Math.abs((new Date(a) - new Date(b)) / 86400000)

/**
 * זיהוי חריגות: חיובים כפולים, מנויים שלא נרשמו, עליית מחיר במנוי, ועסקאות חריגות בגודלן.
 * כל התראה מקבלת id יציב כדי שאפשר יהיה לסמן "זה בסדר".
 */
export function detectAnomalies(state, cats) {
  const out = []
  const dismissed = new Set(state.dismissedAlerts || [])
  const since = addMonths(currentMonth(), -6)
  const recent = state.transactions.filter((t) => t.type === 'expense' && monthKey(t.date) >= since)

  // 1. חיובים כפולים
  const byKey = {}
  for (const t of recent) {
    if (t.source === 'recurring' || t.installment) continue
    const k = `${normName(t.description)}|${Math.round(t.amount * 100)}`
    ;(byKey[k] ||= []).push(t)
  }
  for (const list of Object.values(byKey)) {
    const sorted = list.sort((a, b) => a.date.localeCompare(b.date))
    for (let i = 1; i < sorted.length; i++) {
      if (dayDiff(sorted[i].date, sorted[i - 1].date) <= 3) {
        const id = `dup:${sorted[i - 1].id}:${sorted[i].id}`
        if (!dismissed.has(id)) out.push({ id, kind: 'duplicate', severity: 'high', emoji: '👯', title: 'חיוב כפול אפשרי', text: `"${sorted[i].description}" חויב פעמיים באותו סכום ${(() => { const d = Math.round(dayDiff(sorted[i].date, sorted[i - 1].date)); return d === 0 ? 'באותו יום' : d === 1 ? 'בהפרש של יום אחד' : `בהפרש של ${d} ימים` })()}.`, amount: sorted[i].amount, tx: sorted[i], other: sorted[i - 1] })
      }
    }
  }

  // 2. מנויים: אותו בית עסק ב-3 חודשים לפחות בסכום דומה
  const byMerchant = {}
  for (const t of recent) { if (t.source === 'recurring' || t.installment || t.oneTime) continue; (byMerchant[normName(t.description)] ||= []).push(t) }
  const recurringNames = (state.recurring || []).map((r) => normName(r.name))
  for (const [name, list] of Object.entries(byMerchant)) {
    if (!name) continue
    const months = new Set(list.map((t) => monthKey(t.date)))
    // מנוי = חיוב אחד בחודש, בסכום קבוע (מותר שינוי מחיר אחד)
    if (months.size < 3 || list.length !== months.size) continue
    const sorted = list.sort((a, b) => a.date.localeCompare(b.date))
    const amounts = sorted.map((t) => Math.round(t.amount * 100))
    const changes = amounts.filter((a, i) => i > 0 && a !== amounts[i - 1]).length
    const med = median(sorted.map((t) => t.amount))
    if (med > 500 || changes > 1) continue
    const last = sorted[sorted.length - 1]
    const changeIdx = amounts.findIndex((a, i) => i > 0 && a !== amounts[i - 1])
    const prevAmt = changeIdx > 0 ? sorted[changeIdx - 1].amount : last.amount
    if (changeIdx > 0 && changeIdx >= sorted.length - 3 && last.amount > prevAmt * 1.03) {
      const id = `price:${name}:${last.id}`
      if (!dismissed.has(id)) out.push({ id, kind: 'price', severity: 'medium', emoji: '📈', title: 'עליית מחיר במנוי', text: `"${last.description}" עלה מ-₪${prevAmt.toFixed(2)} ל-₪${last.amount.toFixed(2)} (${Math.round(((last.amount - prevAmt) / prevAmt) * 100)}%+). כדאי לבדוק אם המנוי עדיין שווה את זה.`, amount: last.amount, tx: last })
    }
    if (!recurringNames.some((r) => r && (r.includes(name) || name.includes(r)))) {
      const id = `sub:${name}`
      if (!dismissed.has(id)) out.push({ id, kind: 'subscription', severity: 'low', emoji: '🔁', title: 'מנוי שלא רשום', text: `"${last.description}" מחויב כל חודש (₪${last.amount.toFixed(2)}, כ-₪${Math.round(last.amount * 12)} בשנה) ולא מופיע בהוצאות הקבועות. עדיין בשימוש?`, amount: med, tx: last, months: months.size })
    }
  }

  // 3. עסקה חריגה בגודלה לעומת הקטגוריה
  const byCat = {}
  for (const t of recent) (byCat[t.categoryId] ||= []).push(t.amount)
  for (const t of recent) {
    if (t.oneTime || t.source === 'recurring' || daysUntil(t.date) < -62) continue
    const arr = byCat[t.categoryId]
    if (!arr || arr.length < 5) continue
    const med = median(arr)
    if (t.amount > 300 && t.amount > med * 4) {
      const id = `big:${t.id}`
      if (!dismissed.has(id)) out.push({ id, kind: 'large', severity: 'medium', emoji: '🚨', title: `הוצאה חריגה ב${cats.get(t.categoryId).name}`, text: `"${t.description}" — ₪${Math.round(t.amount).toLocaleString('he-IL')}, פי ${Math.round(t.amount / med)} מעסקה רגילה בקטגוריה. אם זו הוצאה חד-פעמית, סמנו אותה ככזו כדי שלא תעוות את המאזן השוטף.`, amount: t.amount, tx: t })
    }
  }

  const order = { high: 0, medium: 1, low: 2 }
  return out.sort((a, b) => order[a.severity] - order[b.severity])
}
