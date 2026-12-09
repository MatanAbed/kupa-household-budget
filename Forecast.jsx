import { useMemo, useState } from 'react'
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine } from 'recharts'
import { CalendarRange, Landmark, CalendarClock, TriangleAlert } from 'lucide-react'
import { useStore, useCategories } from '../lib/store'
import { buildForecast } from '../lib/forecast'
import { Card, Money, Segmented, ChartTooltip, Badge, CatIcon, Input, cx } from '../components/ui'
import { monthShort, monthLabel, fmtShort, fmtDate, daysUntil } from '../lib/format'

const axis = { fontSize: 12, fill: '#94A3B8' }

export default function Forecast() {
  const { state, setSettings } = useStore()
  const cats = useCategories()
  const [ahead, setAhead] = useState(6)
  const fc = useMemo(() => buildForecast(state, cats, ahead), [state, cats, ahead])
  const data = fc.rows.map((r) => ({ ...r, label: monthShort(r.month) }))
  const negative = fc.rows.filter((r) => r.net < 0)
  const upcoming = fc.events.filter((e) => e.type === 'expense' && daysUntil(e.date) <= 60)
  const hasBalance = Number(state.settings.currentBalance) > 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented value={ahead} onChange={setAhead} options={[{ value: 3, label: '3 חודשים' }, { value: 6, label: '6 חודשים' }, { value: 12, label: '12 חודשים' }]} />
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900">
          <Landmark size={16} className="text-indigo-500" />
          <span className="text-xs font-semibold text-slate-500">יתרה נוכחית בעו״ש</span>
          <Input className="money h-8 w-28" inputMode="numeric" placeholder="לא חובה" value={state.settings.currentBalance || ''} onChange={(e) => setSettings({ currentBalance: Number(e.target.value.replace(/[^\d-]/g, '')) || 0 })} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="הכנסה צפויה לחודש" value={<Money value={fc.avgIncome} />} sub="ממוצע 3 חודשים אחרונים" color="#10B981" />
        <Tile label="הוצאה משתנה צפויה" value={<Money value={fc.avgVariable} />} sub="סופר, בילויים, רכב ועוד" color="#A78BFA" />
        <Tile label={`צפי חיסכון ב-${ahead} חודשים`} value={<Money value={fc.rows.reduce((s, r) => s + r.net, 0)} signed />} sub={negative.length ? `${negative.length} חודשים צפויים בגירעון` : 'כל החודשים צפויים ברווח 🎉'} color="#6366F1" />
        <Tile label={hasBalance ? `יתרה צפויה ב${monthLabel(fc.rows[fc.rows.length - 1].month)}` : 'יתרה צפויה'} value={hasBalance ? <Money value={fc.rows[fc.rows.length - 1].balance} /> : '—'} sub={hasBalance ? 'לפי היתרה שהזנתם' : 'הזינו יתרה נוכחית למעלה'} color="#F59E0B" />
      </div>

      <Card title="תחזית תזרים" icon={CalendarRange} subtitle="עמודות = הוצאות צפויות לפי סוג · קו = הכנסה צפויה · קו מקווקו = יתרה מצטברת">
        <div className="h-80">
          <ResponsiveContainer>
            <ComposedChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#94A3B8" strokeOpacity={0.18} vertical={false} />
              <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} reversed />
              <YAxis yAxisId="l" orientation="right" tick={axis} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
              <YAxis yAxisId="r" orientation="left" tick={{ ...axis, fill: '#F59E0B' }} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
              <Tooltip content={<ChartTooltip hideZero />} cursor={{ fill: '#6366F1', fillOpacity: 0.06 }} />
              <Legend formatter={(v) => <span className="text-sm text-slate-600 dark:text-slate-300">{v}</span>} />
              <ReferenceLine yAxisId="r" y={0} stroke="#94A3B8" strokeOpacity={0.5} />
              <Bar yAxisId="l" dataKey="recurring" name="הוצאות קבועות" stackId="e" fill="#6366F1" maxBarSize={48} />
              <Bar yAxisId="l" dataKey="installments" name="תשלומים" stackId="e" fill="#0EA5E9" maxBarSize={48} />
              <Bar yAxisId="l" dataKey="checks" name="צ׳קים" stackId="e" fill="#F97316" maxBarSize={48} />
              <Bar yAxisId="l" dataKey="variable" name="הוצאה משתנה" stackId="e" fill="#A78BFA" radius={[8, 8, 0, 0]} maxBarSize={48} />
              <Line yAxisId="l" type="monotone" dataKey="income" name="הכנסה צפויה" stroke="#10B981" strokeWidth={3} dot={{ r: 4, fill: '#10B981' }} />
              <Line yAxisId="r" type="monotone" dataKey="balance" name={hasBalance ? 'יתרה צפויה' : 'חיסכון מצטבר'} stroke="#F59E0B" strokeWidth={2.5} strokeDasharray="6 4" dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card title="פירוט לפי חודש" icon={CalendarRange} className="lg:col-span-3">
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-xs text-slate-500"><tr className="border-b border-slate-100 dark:border-slate-800">
                {['חודש', 'הכנסה', 'קבועות', 'תשלומים', 'צ׳קים', 'משתנה', 'נטו'].map((h) => <th key={h} className="p-2 text-right font-semibold">{h}</th>)}
              </tr></thead>
              <tbody>
                {fc.rows.map((r) => (
                  <tr key={r.month} className="border-b border-slate-50 dark:border-slate-800/60">
                    <td className="p-2 font-semibold text-slate-700 dark:text-slate-200">{monthLabel(r.month)}</td>
                    <td className="p-2 text-emerald-600"><Money value={r.income} /></td>
                    <td className="p-2"><Money value={r.recurring} /></td>
                    <td className="p-2"><Money value={r.installments} /></td>
                    <td className="p-2"><Money value={r.checks} /></td>
                    <td className="p-2"><Money value={r.variable} /></td>
                    <td className={cx('p-2 font-bold', r.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500')}><Money value={r.net} signed /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {negative.length > 0 && <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-200"><TriangleAlert size={16} className="mt-0.5 shrink-0" />צפוי גירעון ב{negative.map((r) => monthLabel(r.month)).join(', ')}. כדאי להיערך מראש או להקטין הוצאות משתנות.</div>}
          {fc.hasRentRecurring && <p className="mt-3 text-xs text-slate-400">💡 הצ׳קים לבעל הדירה מוצגים לידיעה בלבד — השכירות כבר נספרת כהוצאה קבועה, כדי שלא תיספר פעמיים.</p>}
        </Card>

        <Card title="תשלומים קרובים (60 יום)" icon={CalendarClock} className="lg:col-span-2">
          <div className="scroll-thin max-h-[420px] space-y-1 overflow-y-auto">
            {upcoming.length ? upcoming.map((e, i) => {
              const d = daysUntil(e.date)
              return (
                <div key={i} className={cx('flex items-center gap-3 rounded-xl px-1.5 py-2', e.info && 'opacity-60')}>
                  <CatIcon cat={cats.get(e.categoryId)} size={34} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{e.label}</div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500"><span className="num">{fmtDate(e.date)}</span><Badge color={d <= 7 ? 'amber' : 'slate'}>{d === 0 ? 'היום' : d === 1 ? 'מחר' : `בעוד ${d} ימים`}</Badge><span>{e.kind}</span></div>
                  </div>
                  <Money value={e.amount} className="text-sm font-bold text-slate-800 dark:text-white" />
                </div>
              )
            }) : <p className="py-6 text-center text-sm text-slate-500">אין תשלומים צפויים ב-60 הימים הקרובים.</p>}
          </div>
        </Card>
      </div>
    </div>
  )
}

function Tile({ label, value, sub, color }) {
  return (
    <div className="fade-up relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
      <div className="absolute inset-y-0 right-0 w-1.5" style={{ background: color }} />
      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{value}</div>
      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</div>
    </div>
  )
}
