import { addMonths, currentMonth, monthKey, monthsBetween, pad, daysInMonth, todayISO } from './format'
import { average } from './calc'

/**
 * תחזית תזרים לחודשים הבאים:
 * הכנסות צפויות (ממוצע משכורות), הוצאות קבועות, תשלומים שנותרו, צ'קים דחויים והוצאה משתנה ממוצעת.
 */
export function buildForecast(state, cats, monthsAhead = 6) {
  const cur = currentMonth()
  const today = todayISO()
  const months = monthsBetween(addMonths(cur, 1), addMonths(cur, monthsAhead))
  const past3 = [1, 2, 3].map((i) => addMonths(cur, -i))
  const txByMonth = (m) => state.transactions.filter((t) => monthKey(t.date) === m)

  // הכנסה צפויה: ממוצע הכנסות שוטפות (לא חד-פעמיות) ב-3 החודשים האחרונים
  const avgIncome = average(past3.map((m) => txByMonth(m).filter((t) => t.type === 'income' && !t.oneTime).reduce((s, t) => s + t.amount, 0)))

  // הוצאה משתנה: קטגוריות לא-קבועות, בלי עסקאות קבועות, תשלומים וחד-פעמיות
  const fixedIds = new Set(cats.expense.filter((c) => c.fixed).map((c) => c.id))
  const isVariable = (t) => t.type === 'expense' && !t.oneTime && !t.installment && t.source !== 'recurring' && !fixedIds.has(t.categoryId)
  const avgVariable = average(past3.map((m) => txByMonth(m).filter(isVariable).reduce((s, t) => s + t.amount, 0)))

  const hasRentRecurring = (state.recurring || []).some((r) => r.active && r.categoryId === 'rent')
  const events = [] // אירועי תשלום עם תאריך
  const rows = months.map((m) => ({ month: m, income: avgIncome, recurring: 0, installments: 0, checks: 0, variable: avgVariable }))
  const rowOf = Object.fromEntries(rows.map((r) => [r.month, r]))

  // הוצאות והכנסות קבועות
  for (const r of state.recurring || []) {
    if (!r.active) continue
    for (const m of months) {
      if (r.startMonth > m || (r.endMonth && r.endMonth < m)) continue
      if (r.frequency === 'bimonthly' && (monthsBetween(r.startMonth, m).length - 1) % 2 !== 0) continue
      const amt = Number(r.amount) || 0
      if (r.type === 'income') rowOf[m].income += amt
      else rowOf[m].recurring += amt
      events.push({ date: `${m}-${pad(Math.min(r.day || 1, daysInMonth(m)))}`, label: r.name, amount: amt, kind: r.frequency === 'bimonthly' ? 'דו-חודשי' : 'קבוע', categoryId: r.categoryId, type: r.type || 'expense' })
    }
  }

  // תשלומים: עסקאות עתידיות שכבר קיימות + תשלומים שנותרו מעסקאות מיובאות
  const future = state.transactions.filter((t) => t.date > today && t.type === 'expense' && t.source !== 'recurring')
  for (const t of future) {
    const m = monthKey(t.date)
    if (!rowOf[m]) continue
    if (t.installment) rowOf[m].installments += t.amount; else rowOf[m].recurring += t.amount
    events.push({ date: t.date, label: t.description, amount: t.amount, kind: t.installment ? `תשלום ${t.installment.n}/${t.installment.total}` : 'מתוכנן', categoryId: t.categoryId, type: 'expense' })
  }
  const latest = {}
  for (const t of state.transactions) {
    if (!t.installment || t.installment.groupId) continue
    const key = `${t.description}|${t.installment.total}|${Math.round(t.amount)}`
    if (!latest[key] || latest[key].installment.n < t.installment.n) latest[key] = t
  }
  for (const t of Object.values(latest)) {
    const left = t.installment.total - t.installment.n
    for (let k = 1; k <= left; k++) {
      const m = addMonths(monthKey(t.date), k)
      if (!rowOf[m]) continue
      const exists = state.transactions.some((x) => x.description === t.description && monthKey(x.date) === m)
      if (exists) continue
      rowOf[m].installments += t.amount
      events.push({ date: `${m}-${t.date.slice(8, 10)}`, label: t.description, amount: t.amount, kind: `תשלום ${t.installment.n + k}/${t.installment.total}`, categoryId: t.categoryId, type: 'expense' })
    }
  }

  // צ'קים דחויים שלא נפרעו (אם אין הוצאה קבועה לשכירות — נספרים בתזרים)
  for (const c of state.apartment?.checks || []) {
    if (c.cleared || c.date <= today) continue
    const m = monthKey(c.date)
    if (!hasRentRecurring && rowOf[m]) rowOf[m].checks += Number(c.amount) || 0
    if (rowOf[m]) events.push({ date: c.date, label: `צ׳ק שכירות${c.number ? ` #${c.number}` : ''}`, amount: Number(c.amount) || 0, kind: hasRentRecurring ? 'צ׳ק (כלול בשכירות)' : 'צ׳ק', categoryId: 'rent', type: 'expense', info: hasRentRecurring })
  }

  let balance = Number(state.settings.currentBalance) || 0
  for (const r of rows) {
    r.expense = r.recurring + r.installments + r.checks + r.variable
    r.net = r.income - r.expense
    balance += r.net
    r.balance = balance
  }
  events.sort((a, b) => a.date.localeCompare(b.date))
  return { rows, events, avgIncome, avgVariable, hasRentRecurring }
}
