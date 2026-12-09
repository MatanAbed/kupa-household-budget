import { effectiveItems, summarize, average } from './calc'
import { addMonths, currentMonth, daysInMonth, fmt, daysUntil, monthLabel } from './format'

const BILL_CATS = ['electricity', 'water', 'arnona', 'gas', 'internet', 'vaad', 'insurance', 'subs']

export function buildInsights(state, data, cats, ui) {
  const out = []
  const month = ui.view === 'year' ? (ui.month.slice(0, 4) === currentMonth().slice(0, 4) ? currentMonth() : `${ui.month.slice(0, 4)}-12`) : ui.month
  const raw = effectiveItems(state.transactions, { spread: false, includeOneTime: true })

  // 1. חריגה בחשבונות קבועים (לפי החיוב בפועל, לא פריסה)
  for (const cid of BILL_CATS) {
    const cat = cats.get(cid)
    let m = month; let amt = summarize(raw, [m]).byCat[cid] || 0
    if (!amt) { m = addMonths(month, -1); amt = summarize(raw, [m]).byCat[cid] || 0 }
    if (!amt) continue
    const prev = []
    for (let i = 1; i <= 12; i++) { const v = summarize(raw, [addMonths(m, -i)]).byCat[cid] || 0; if (v) prev.push(v) }
    if (prev.length < 2) continue
    const avg = average(prev)
    const diff = ((amt - avg) / avg) * 100
    if (diff >= 15) {
      out.push({ kind: 'warn', emoji: cat.emoji, title: `חריגה ב${cat.name}`, text: `חשבון ה${cat.name} ${m === month ? 'החודש' : 'האחרון'} גבוה ב-${Math.round(diff)}% מהממוצע שלכם (${fmt(amt)} לעומת ממוצע ${fmt(avg)}).`, score: 90 + diff / 10 })
    } else if (diff <= -15 && m !== currentMonth()) {
      out.push({ kind: 'good', emoji: cat.emoji, title: `חיסכון ב${cat.name}`, text: `חשבון ה${cat.name} ${m === month ? 'החודש' : 'האחרון'} נמוך ב-${Math.round(-diff)}% מהממוצע. יפה מאוד!`, score: 40 })
    }
  }

  const items = data.items
  const cur = summarize(items, [month])
  const prev3 = [1, 2, 3].map((i) => summarize(items, [addMonths(month, -i)]))

  // 2. קטגוריה משתנה שזינקה
  const variable = cats.expense.filter((c) => !c.fixed)
  let best = null
  for (const c of variable) {
    const v = cur.byCat[c.id] || 0
    const avg = average(prev3.map((p) => p.byCat[c.id] || 0))
    if (avg > 0 && v - avg > 250 && (v - avg) / avg > 0.3 && (!best || v - avg > best.d)) best = { c, v, avg, d: v - avg }
  }
  if (best) out.push({ kind: 'warn', emoji: best.c.emoji, title: `${best.c.name} בעלייה`, text: `הוצאתם ${fmt(best.v)} על ${best.c.name} — ${fmt(best.d)} יותר מהממוצע של 3 החודשים הקודמים.`, score: 70 })

  // 3. חריגות תקציב
  const budget = state.budgets[month] || {}
  const overs = Object.entries(budget).filter(([cid, b]) => b > 0 && (cur.byCat[cid] || 0) > b).map(([cid, b]) => ({ cat: cats.get(cid), over: (cur.byCat[cid] || 0) - b }))
  if (overs.length) {
    overs.sort((a, b) => b.over - a.over)
    out.push({ kind: 'warn', emoji: '🎯', title: `${overs.length} קטגוריות מעל התקציב`, text: `החריגה הגדולה: ${overs[0].cat.emoji} ${overs[0].cat.name} (${fmt(overs[0].over)} מעל היעד).`, score: 75 })
  }

  // 4. קצב הוצאות בחודש הנוכחי
  if (month === currentMonth()) {
    const day = new Date().getDate(); const dim = daysInMonth(month)
    const variableSpent = variable.reduce((s, c) => s + (cur.byCat[c.id] || 0), 0)
    const avgVar = average(prev3.map((p) => variable.reduce((s, c) => s + (p.byCat[c.id] || 0), 0)))
    if (day >= 4 && day < dim && avgVar > 0) {
      const proj = (variableSpent / day) * dim
      const d = ((proj - avgVar) / avgVar) * 100
      out.push({ kind: d > 10 ? 'warn' : 'info', emoji: '📈', title: 'תחזית לסוף החודש', text: `בקצב הנוכחי ההוצאות המשתנות יגיעו לכ-${fmt(proj)} — ${d > 0 ? `${Math.round(d)}% מעל` : `${Math.round(-d)}% מתחת ל`}ממוצע החודשים הקודמים.`, score: 60 })
    }
  }

  // 5. אחוז חיסכון
  const target = state.settings.savingsTargetPct || 20
  if (cur.income > 0 && cur.savingsRate >= target) out.push({ kind: 'good', emoji: '🌱', title: 'עמדתם ביעד החיסכון!', text: `חסכתם ${Math.round(cur.savingsRate)}% מההכנסות ב${monthLabel(month)} — מעל היעד של ${target}%.`, score: 55 })

  // 6. מנויים
  const subsMonthly = cur.byCat.subs || 0
  if (subsMonthly > 0) out.push({ kind: 'info', emoji: '📺', title: 'המנויים שלכם', text: `${fmt(subsMonthly)} בחודש = ${fmt(subsMonthly * 12)} בשנה. שווה לעבור פעם ברבעון ולבטל מה שלא בשימוש.`, score: 20 })

  // 7. אופציה בחוזה
  const dOpt = daysUntil(state.apartment?.optionNoticeDate)
  if (dOpt != null && dOpt >= 0 && dOpt <= 75) out.push({ kind: 'warn', emoji: '🏠', title: 'מועד הודעה על מימוש אופציה', text: `נותרו ${dOpt} ימים להודיע לבעל הדירה אם ממשיכים לשנה נוספת.`, score: 95 })

  // 8. מטרה קרובה
  const near = (state.goals || []).filter((g) => g.saved < g.target).sort((a, b) => b.saved / b.target - a.saved / a.target)[0]
  if (near && near.saved / near.target > 0.5) out.push({ kind: 'good', emoji: near.emoji, title: `כמעט שם: ${near.name}`, text: `השלמתם ${Math.round((near.saved / near.target) * 100)}% — נשארו ${fmt(near.target - near.saved)} בלבד.`, score: 35 })

  return out.sort((a, b) => b.score - a.score)
}
