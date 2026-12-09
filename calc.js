import { addMonths, monthKey, monthsBetween, currentMonth, daysInMonth, pad, uid, todayISO } from './format'

/** מפרק עסקה לפריטים אפקטיביים לפי חודש/קטגוריה (כולל פיצול ופריסת דו-חודשי) */
export function effectiveItems(transactions, { spread = false, includeOneTime = true } = {}) {
  const items = []
  for (const t of transactions) {
    if (!includeOneTime && t.oneTime) continue
    const parts = t.splits?.length ? t.splits : [{ categoryId: t.categoryId, amount: t.amount }]
    const month = monthKey(t.date)
    for (const p of parts) {
      const base = { type: t.type, categoryId: p.categoryId, tx: t, oneTime: !!t.oneTime }
      if (spread && t.bimonthly && t.type === 'expense') {
        // חשבון דו-חודשי: חצי לחודש הקודם (תקופת החיוב) וחצי לחודש החיוב
        items.push({ ...base, month: addMonths(month, -1), amount: p.amount / 2 })
        items.push({ ...base, month, amount: p.amount / 2 })
      } else {
        items.push({ ...base, month, amount: p.amount })
      }
    }
  }
  return items
}

export function summarize(items, months) {
  const set = months ? new Set(months) : null
  const res = { income: 0, expense: 0, byCat: {}, oneTimeExpense: 0 }
  for (const it of items) {
    if (set && !set.has(it.month)) continue
    if (it.type === 'income') res.income += it.amount
    else { res.expense += it.amount; if (it.oneTime) res.oneTimeExpense += it.amount }
    res.byCat[it.categoryId] = (res.byCat[it.categoryId] || 0) + it.amount
  }
  res.net = res.income - res.expense
  res.savingsRate = res.income > 0 ? (res.net / res.income) * 100 : 0
  return res
}

export function monthlySeries(items, months) {
  const map = Object.fromEntries(months.map((m) => [m, { month: m, income: 0, expense: 0, byCat: {} }]))
  for (const it of items) {
    const r = map[it.month]; if (!r) continue
    if (it.type === 'income') r.income += it.amount
    else r.expense += it.amount
    r.byCat[it.categoryId] = (r.byCat[it.categoryId] || 0) + it.amount
  }
  let cum = 0
  return months.map((m) => { const r = map[m]; r.net = r.income - r.expense; cum += r.net; r.cumulative = cum; return r })
}

export function dataMonths(state) {
  const ms = state.transactions.map((t) => monthKey(t.date)).sort()
  const cur = currentMonth()
  if (!ms.length) return [cur]
  return monthsBetween(ms[0], ms[ms.length - 1] > cur ? ms[ms.length - 1] : cur)
}

/** חודשים רצופים ברווח (מסתיים בחודש האחרון שהסתיים או הנוכחי אם ברווח) */
export function computeStreak(items, upToMonth, firstMonth) {
  let streak = 0; let m = upToMonth
  const s0 = summarize(items, [m])
  if (s0.net <= 0) m = addMonths(m, -1)
  while (m >= firstMonth) {
    const s = summarize(items, [m])
    if (s.income === 0 && s.expense === 0) break
    if (s.net > 0) { streak++; m = addMonths(m, -1) } else break
  }
  return streak
}

/** יצירה אוטומטית של הוצאות קבועות עד היום */
export function generateRecurring(state, upTo = todayISO()) {
  const generated = { ...(state.generatedRecurring || {}) }
  const newTx = []
  const upToMonth = upTo.slice(0, 7)
  for (const r of state.recurring || []) {
    if (!r.active || !r.startMonth) continue
    const end = r.endMonth && r.endMonth < upToMonth ? r.endMonth : upToMonth
    for (const m of monthsBetween(r.startMonth, end)) {
      const key = `${r.id}|${m}`
      if (generated[key]) continue
      const diff = monthsBetween(r.startMonth, m).length - 1
      if (r.frequency === 'bimonthly' && diff % 2 !== 0) continue
      const day = Math.min(r.day || 1, daysInMonth(m))
      const date = `${m}-${pad(day)}`
      if (date > upTo) continue
      generated[key] = true
      newTx.push({
        id: uid(), date, amount: Number(r.amount) || 0, type: r.type || 'expense', categoryId: r.categoryId,
        description: r.name, method: r.method || 'standing', oneTime: false, source: 'recurring', recurringId: r.id,
        bimonthly: r.frequency === 'bimonthly', partnerId: r.partnerId || '',
      })
    }
  }
  if (!newTx.length) return null
  return { transactions: [...state.transactions, ...newTx], generatedRecurring: generated }
}

export function txHash(t) {
  return `${t.date}|${Math.round(Number(t.amount) * 100)}|${(t.description || '').replace(/\s+/g, ' ').trim().toLowerCase()}`
}

export function categorize(description, rules) {
  const d = (description || '').toLowerCase()
  // כללי משתמש קודמים לכללים מובנים, וכלל ארוך יותר קודם
  const sorted = [...rules].sort((a, b) => (a.builtin === b.builtin ? b.keyword.length - a.keyword.length : a.builtin ? 1 : -1))
  for (const r of sorted) if (r.keyword && d.includes(r.keyword.toLowerCase())) return r.categoryId
  return null
}

export function average(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0 }
