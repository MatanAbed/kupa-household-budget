import { useMemo, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell } from 'recharts'
import { Printer, FileBarChart, ChevronRight, ChevronLeft, Store } from 'lucide-react'
import { useStore, useCategories } from '../lib/store'
import { effectiveItems, summarize, monthlySeries } from '../lib/calc'
import { Card, Money, Button, ChartTooltip, cx, Progress } from '../components/ui'
import { HEB_MONTHS, HEB_MONTHS_SHORT, monthsBetween, fmtShort, todayISO } from '../lib/format'

const yearMonths = (y) => monthsBetween(`${y}-01`, `${y}-12`)

function Delta({ now, before, invert }) {
  if (!before) return <span className="text-xs text-slate-400">—</span>
  const d = ((now - before) / Math.abs(before)) * 100
  const good = invert ? d <= 0 : d >= 0
  return <span className={cx('num text-xs font-bold', good ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500')}>{d >= 0 ? '▲' : '▼'} {Math.abs(Math.round(d))}%</span>
}

export default function AnnualReport() {
  const { state } = useStore()
  const cats = useCategories()
  const [year, setYear] = useState(new Date().getFullYear())
  const items = useMemo(() => effectiveItems(state.transactions, { spread: state.settings.spreadBimonthly, includeOneTime: true }), [state.transactions, state.settings.spreadBimonthly])
  const ms = yearMonths(year); const pms = yearMonths(year - 1)
  const cur = summarize(items, ms); const prev = summarize(items, pms)
  const series = monthlySeries(items, ms); const pseries = monthlySeries(items, pms)
  const hasPrev = prev.income > 0 || prev.expense > 0
  const activeMonths = series.filter((r) => r.income || r.expense).length
  const chart = series.map((r, i) => ({ label: HEB_MONTHS_SHORT[i], net: Math.round(r.net), prevNet: Math.round(pseries[i].net), income: Math.round(r.income), expense: Math.round(r.expense) }))
  const catRows = cats.expense.map((c) => ({ c, v: cur.byCat[c.id] || 0, p: prev.byCat[c.id] || 0 })).filter((r) => r.v || r.p).sort((a, b) => b.v - a.v)
  const merchants = useMemo(() => {
    const m = {}
    state.transactions.filter((t) => t.type === 'expense' && t.date.startsWith(String(year))).forEach((t) => { const k = (t.description || '').trim(); if (!k) return; m[k] = m[k] || { name: k, total: 0, count: 0, cat: t.categoryId }; m[k].total += t.amount; m[k].count++ })
    return Object.values(m).sort((a, b) => b.total - a.total).slice(0, 10)
  }, [state.transactions, year])
  const best = [...series].filter((r) => r.income || r.expense).sort((a, b) => b.net - a.net)

  const print = () => {
    const html = document.documentElement
    const wasDark = html.classList.contains('dark')
    html.classList.remove('dark')
    const restore = () => { if (wasDark) html.classList.add('dark'); window.removeEventListener('afterprint', restore) }
    window.addEventListener('afterprint', restore)
    setTimeout(() => window.print(), 50)
  }

  return (
    <div className="report space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
          <button onClick={() => setYear(year - 1)} className="p-2 text-slate-500 hover:text-indigo-600 cursor-pointer"><ChevronRight size={18} /></button>
          <span className="num px-2 text-lg font-black dark:text-white">{year}</span>
          <button onClick={() => setYear(year + 1)} className="p-2 text-slate-500 hover:text-indigo-600 cursor-pointer"><ChevronLeft size={18} /></button>
        </div>
        <Button onClick={print}><Printer size={16} />הדפסה / שמירה כ-PDF</Button>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 p-6 text-white shadow-xl print:rounded-none print:shadow-none">
        <div className="text-sm font-semibold text-white/80">{state.settings.householdName} · {state.settings.partners.map((p) => p.name).join(' & ')}</div>
        <h2 className="mt-1 text-3xl font-black">דוח שנתי {year} <span className="text-lg font-semibold text-white/80">(ינואר–דצמבר)</span></h2>
        <div className="mt-1 text-xs text-white/70">הופק ב-{todayISO().split('-').reverse().join('/')} · {activeMonths} חודשים עם נתונים</div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[['הכנסות', cur.income, prev.income], ['הוצאות', cur.expense, prev.expense, true], ['רווח נקי', cur.net, prev.net], ['אחוז חיסכון', null, null]].map(([l, v, p, inv]) => (
            <div key={l} className="rounded-2xl bg-white/15 p-3">
              <div className="text-xs text-white/80">{l}</div>
              <div className="mt-1 text-xl font-black">{v == null ? <span className="num">{Math.round(cur.savingsRate)}%</span> : <Money value={v} signed={l === 'רווח נקי'} />}</div>
              {hasPrev && v != null && <div className="mt-0.5 text-[11px] text-white/80">שנה קודמת: <Money value={p} /></div>}
            </div>
          ))}
        </div>
        {cur.oneTimeExpense > 0 && <p className="mt-3 text-xs text-white/80">📦 מתוך ההוצאות: <Money value={cur.oneTimeExpense} /> חד-פעמיות / מעבר דירה · רווח שוטף ללא חד-פעמיות: <Money value={cur.net + cur.oneTimeExpense} signed /></p>}
      </div>

      <Card title={hasPrev ? `רווח חודשי ${year} מול ${year - 1}` : `הכנסות והוצאות לפי חודש ${year}`} icon={FileBarChart} subtitle={hasPrev ? 'השוואה שנה מול שנה' : `אין עדיין נתונים לשנת ${year - 1} — ההשוואה תופיע אוטומטית בשנה הבאה`}>
        <div className="h-72 print:hidden">
          <ResponsiveContainer>
            <BarChart data={chart} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#94A3B8" strokeOpacity={0.18} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} reversed />
              <YAxis orientation="right" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
              <Tooltip content={<ChartTooltip hideZero />} cursor={{ fill: '#6366F1', fillOpacity: 0.06 }} />
              <Legend formatter={(v) => <span className="text-sm text-slate-600 dark:text-slate-300">{v}</span>} />
              {hasPrev ? <>
                <Bar dataKey="prevNet" name={`רווח ${year - 1}`} fill="#CBD5E1" radius={[6, 6, 6, 6]} maxBarSize={20} isAnimationActive={false} />
                <Bar dataKey="net" name={`רווח ${year}`} radius={[6, 6, 6, 6]} maxBarSize={20} isAnimationActive={false}>{chart.map((r, i) => <Cell key={i} fill={r.net >= 0 ? '#10B981' : '#FB7185'} />)}</Bar>
              </> : <>
                <Bar dataKey="income" name="הכנסות" fill="#14B8A6" radius={[6, 6, 0, 0]} maxBarSize={20} isAnimationActive={false} />
                <Bar dataKey="expense" name="הוצאות" fill="#A78BFA" radius={[6, 6, 0, 0]} maxBarSize={20} isAnimationActive={false} />
              </>}
            </BarChart>
          </ResponsiveContainer>
        </div>
        {/* גרסה בגודל קבוע להדפסה (ResponsiveContainer לא מתעדכן ברוחב הדף המודפס) */}
        <div className="hidden print:block" dir="ltr"><BarChart width={680} height={260} data={chart} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#94A3B8" strokeOpacity={0.18} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} reversed />
              <YAxis orientation="right" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
              <Tooltip content={<ChartTooltip hideZero />} cursor={{ fill: '#6366F1', fillOpacity: 0.06 }} />
              <Legend formatter={(v) => <span className="text-sm text-slate-600 dark:text-slate-300">{v}</span>} />
              {hasPrev ? <>
                <Bar dataKey="prevNet" name={`רווח ${year - 1}`} fill="#CBD5E1" radius={[6, 6, 6, 6]} maxBarSize={20} isAnimationActive={false} />
                <Bar dataKey="net" name={`רווח ${year}`} radius={[6, 6, 6, 6]} maxBarSize={20} isAnimationActive={false}>{chart.map((r, i) => <Cell key={i} fill={r.net >= 0 ? '#10B981' : '#FB7185'} />)}</Bar>
              </> : <>
                <Bar dataKey="income" name="הכנסות" fill="#14B8A6" radius={[6, 6, 0, 0]} maxBarSize={20} isAnimationActive={false} />
                <Bar dataKey="expense" name="הוצאות" fill="#A78BFA" radius={[6, 6, 0, 0]} maxBarSize={20} isAnimationActive={false} />
              </>}
            </BarChart></div>
      </Card>

      <Card title="סיכום חודשי" icon={FileBarChart} className="break-inside-avoid">
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-xs text-slate-500"><tr className="border-b border-slate-100 dark:border-slate-800">
              {['חודש', 'הכנסות', 'הוצאות', 'רווח / הפסד', 'חיסכון', ...(hasPrev ? ['מול שנה קודמת'] : [])].map((h) => <th key={h} className="p-2 text-right font-semibold">{h}</th>)}
            </tr></thead>
            <tbody>
              {series.map((r, i) => (
                <tr key={r.month} className={cx('border-b border-slate-50 dark:border-slate-800/60', !(r.income || r.expense) && 'text-slate-300 dark:text-slate-600')}>
                  <td className="p-2 font-semibold">{HEB_MONTHS[i]}</td>
                  <td className="p-2"><Money value={r.income} /></td>
                  <td className="p-2"><Money value={r.expense} /></td>
                  <td className={cx('p-2 font-bold', r.income || r.expense ? (r.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500') : '')}><Money value={r.net} signed /></td>
                  <td className="num p-2">{r.income ? `${Math.round((r.net / r.income) * 100)}%` : '—'}</td>
                  {hasPrev && <td className="p-2"><Delta now={r.net} before={pseries[i].net} /></td>}
                </tr>
              ))}
              <tr className="bg-slate-50 font-black dark:bg-slate-800/50">
                <td className="p-2">סה״כ</td><td className="p-2"><Money value={cur.income} /></td><td className="p-2"><Money value={cur.expense} /></td>
                <td className="p-2"><Money value={cur.net} signed /></td><td className="num p-2">{Math.round(cur.savingsRate)}%</td>{hasPrev && <td className="p-2"><Delta now={cur.net} before={prev.net} /></td>}
              </tr>
            </tbody>
          </table>
        </div>
        {best.length > 1 && <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">🏆 החודש הטוב ביותר: <b>{HEB_MONTHS[Number(best[0].month.slice(5)) - 1]}</b> (<Money value={best[0].net} signed />) · החודש המאתגר: <b>{HEB_MONTHS[Number(best[best.length - 1].month.slice(5)) - 1]}</b> (<Money value={best[best.length - 1].net} signed />)</p>}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="הוצאות לפי קטגוריה" icon={FileBarChart} className="break-inside-avoid">
          <div className="space-y-2.5">
            {catRows.map(({ c, v, p }) => (
              <div key={c.id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{c.emoji} {c.name}</span>
                  <span className="flex items-center gap-2"><Money value={v} className="font-bold" /><span className="num w-10 text-left text-xs text-slate-400">{cur.expense ? Math.round((v / cur.expense) * 100) : 0}%</span>{hasPrev && <Delta now={v} before={p} invert />}</span>
                </div>
                <Progress value={v} max={catRows[0]?.v || 1} color={c.color} height={6} />
              </div>
            ))}
          </div>
        </Card>
        <Card title="10 בתי העסק המובילים" icon={Store} className="break-inside-avoid">
          <ol className="space-y-2">
            {merchants.map((m, i) => (
              <li key={m.name} className="flex items-center gap-3 text-sm">
                <span className="num flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500 dark:bg-slate-800">{i + 1}</span>
                <span className="flex-1 truncate text-slate-700 dark:text-slate-200">{cats.get(m.cat).emoji} {m.name}</span>
                <span className="text-xs text-slate-400">{m.count}×</span>
                <Money value={m.total} className="font-bold text-slate-800 dark:text-white" />
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {state.goals.length > 0 && (
        <Card title="המטרות שלנו בסוף התקופה" icon={FileBarChart} className="break-inside-avoid">
          <div className="grid gap-3 sm:grid-cols-2">
            {state.goals.map((g) => (
              <div key={g.id}>
                <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{g.emoji} {g.name}</span><span><Money value={g.saved} /> / <Money value={g.target} /></span></div>
                <Progress value={g.saved} max={g.target} color={g.color} />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
