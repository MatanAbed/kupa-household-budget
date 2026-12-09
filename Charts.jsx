import { useMemo, useState } from 'react'
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ReferenceLine, AreaChart, Area, BarChart, PieChart, Pie, LineChart, Legend } from 'recharts'
import { ChartColumn, ChartPie, TrendingUp, Target, Layers, X } from 'lucide-react'
import { useStore, useCategories } from '../lib/store'
import { useData, periodMonths } from '../lib/useData'
import { monthlySeries, summarize } from '../lib/calc'
import { Card, MonthPicker, Segmented, ChartTooltip, Money, cx, periodLabel } from '../components/ui'
import { OneTimeSwitch } from './Dashboard'
import TxTable from '../components/TxTable'
import { monthShort, monthsBetween, addMonths, fmtShort, monthKey } from '../lib/format'

const axis = { fontSize: 12, fill: '#94A3B8' }
const grid = { stroke: '#94A3B8', strokeOpacity: 0.18, vertical: false }

export default function Charts() {
  const { state, ui } = useStore()
  const cats = useCategories()
  const data = useData()
  const [range, setRange] = useState('year')
  const [ieMode, setIeMode] = useState('area')
  const [trendMode, setTrendMode] = useState('stack')
  const [selCat, setSelCat] = useState(null)

  const end = ui.view === 'year' ? `${ui.month.slice(0, 4)}-12` : ui.month
  const rangeMonths0 = range === 'year' ? periodMonths({ view: 'year', month: ui.month }) : monthsBetween(addMonths(end, -(Number(range) - 1)), end)
  const trimmed = rangeMonths0.filter((m) => m >= data.firstMonth && m <= (data.allMonths[data.allMonths.length - 1] || m))
  const rangeMonths = trimmed.length ? trimmed : rangeMonths0
  const series = useMemo(() => monthlySeries(data.items, rangeMonths).map((r) => ({ ...r, label: monthShort(r.month), negExpense: -r.expense })), [data.items, rangeMonths.join()])

  const months = data.months
  const cur = data.cur
  const donut = Object.entries(cur.byCat).filter(([id, v]) => cats.get(id).type === 'expense' && v > 0)
    .map(([id, v]) => ({ id, name: `${cats.get(id).emoji} ${cats.get(id).name}`, value: Math.round(v), fill: cats.get(id).color })).sort((a, b) => b.value - a.value)

  // תקציב מול בפועל
  const budgetMonths = months
  const budgetRows = cats.expense.map((c) => {
    const planned = budgetMonths.reduce((s, m) => s + (Number(state.budgets[m]?.[c.id]) || 0), 0)
    const actual = cur.byCat[c.id] || 0
    return { id: c.id, name: c.name, emoji: c.emoji, planned, actual, color: c.color, over: actual > planned && planned > 0 }
  }).filter((r) => r.planned > 0 || r.actual > 0).sort((a, b) => b.planned - a.planned)

  // מגמות לפי קטגוריה (6 חודשים)
  const last6 = monthsBetween(addMonths(end, -5), end)
  const s6 = monthlySeries(data.items, last6)
  const topCats = useMemo(() => {
    const tot = summarize(data.items, last6).byCat
    return cats.expense.filter((c) => tot[c.id] > 0).sort((a, b) => tot[b.id] - tot[a.id])
  }, [data.items, last6.join(), cats])
  const [hidden, setHidden] = useState(() => new Set())
  const trendData = s6.map((r) => ({ label: monthShort(r.month), ...Object.fromEntries(topCats.map((c) => [c.id, Math.round(r.byCat[c.id] || 0)])) }))

  // טבלת עסקאות מסוננת לפי פלח
  const tableTx = useMemo(() => state.transactions.filter((t) => months.includes(monthKey(t.date)) && t.type === 'expense' && (ui.includeOneTime || !t.oneTime)
    && (!selCat || t.categoryId === selCat || t.splits?.some((s) => s.categoryId === selCat))).sort((a, b) => b.date.localeCompare(a.date)), [state.transactions, months.join(), selCat, ui.includeOneTime])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthPicker />
        <OneTimeSwitch />
      </div>

      {/* רווח והפסד */}
      <Card title="רווח והפסד חודשי" icon={ChartColumn} subtitle="עמודות ירוקות = חודש ברווח · קורל = חודש בהפסד · קו = חיסכון מצטבר"
        action={<Segmented size="sm" value={range} onChange={setRange} options={[{ value: '6', label: '6 ח׳' }, { value: '12', label: '12 ח׳' }, { value: 'year', label: `שנת ${ui.month.slice(0, 4)} (ינו׳–דצמ׳)` }]} />}>
        <div className="h-80">
          <ResponsiveContainer>
            <ComposedChart data={series} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gProfit" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34D399" /><stop offset="100%" stopColor="#10B981" /></linearGradient>
                <linearGradient id="gLoss" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stopColor="#FDA4AF" /><stop offset="100%" stopColor="#FB7185" /></linearGradient>
              </defs>
              <CartesianGrid {...grid} />
              <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} reversed />
              <YAxis yAxisId="l" orientation="right" tick={axis} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
              <YAxis yAxisId="r" orientation="left" tick={{ ...axis, fill: '#6366F1' }} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#6366F1', fillOpacity: 0.06 }} />
              <ReferenceLine yAxisId="l" y={0} stroke="#94A3B8" strokeOpacity={0.5} />
              <Bar yAxisId="l" dataKey="net" name="רווח / הפסד" radius={[8, 8, 8, 8]} maxBarSize={44} animationDuration={900}>
                {series.map((r) => <Cell key={r.month} fill={r.net >= 0 ? 'url(#gProfit)' : 'url(#gLoss)'} />)}
              </Bar>
              <Line yAxisId="r" type="monotone" dataKey="cumulative" name="חיסכון מצטבר" stroke="#6366F1" strokeWidth={3} dot={{ r: 4, fill: '#6366F1', stroke: 'white', strokeWidth: 2 }} activeDot={{ r: 6 }} animationDuration={1300} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        {/* הכנסות מול הוצאות */}
        <Card title="הכנסות מול הוצאות" icon={TrendingUp} subtitle="השוואה חודש אחר חודש"
          action={<Segmented size="sm" value={ieMode} onChange={setIeMode} options={[{ value: 'area', label: 'שטח' }, { value: 'bar', label: 'עמודות' }]} />}>
          <div className="h-72">
            <ResponsiveContainer>
              {ieMode === 'area' ? (
                <AreaChart data={series} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#14B8A6" stopOpacity={0.5} /><stop offset="100%" stopColor="#14B8A6" stopOpacity={0.02} /></linearGradient>
                    <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#A78BFA" stopOpacity={0.5} /><stop offset="100%" stopColor="#A78BFA" stopOpacity={0.02} /></linearGradient>
                  </defs>
                  <CartesianGrid {...grid} />
                  <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} reversed />
                  <YAxis orientation="right" tick={axis} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend formatter={(v) => <span className="text-sm text-slate-600 dark:text-slate-300">{v}</span>} />
                  <Area type="monotone" dataKey="income" name="הכנסות" stroke="#14B8A6" strokeWidth={3} fill="url(#gInc)" animationDuration={1000} />
                  <Area type="monotone" dataKey="expense" name="הוצאות" stroke="#A78BFA" strokeWidth={3} fill="url(#gExp)" animationDuration={1200} />
                </AreaChart>
              ) : (
                <BarChart data={series} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gIncB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2DD4BF" /><stop offset="100%" stopColor="#0D9488" /></linearGradient>
                    <linearGradient id="gExpB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#C4B5FD" /><stop offset="100%" stopColor="#7C3AED" /></linearGradient>
                  </defs>
                  <CartesianGrid {...grid} />
                  <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} reversed />
                  <YAxis orientation="right" tick={axis} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#6366F1', fillOpacity: 0.06 }} />
                  <Legend formatter={(v) => <span className="text-sm text-slate-600 dark:text-slate-300">{v}</span>} />
                  <Bar dataKey="income" name="הכנסות" fill="url(#gIncB)" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="expense" name="הוצאות" fill="url(#gExpB)" radius={[6, 6, 0, 0]} maxBarSize={26} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </Card>

        {/* תקציב מול בפועל */}
        <Card title="תקציב מתוכנן מול בפועל" icon={Target} subtitle={periodLabel(ui)}>
          {budgetRows.length ? (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={budgetRows} margin={{ top: 10, right: 0, left: 0, bottom: 0 }} barGap={2}>
                  <CartesianGrid {...grid} />
                  <XAxis dataKey="emoji" tick={{ fontSize: 16 }} axisLine={false} tickLine={false} reversed interval={0} />
                  <YAxis orientation="right" tick={axis} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
                  <Tooltip content={<ChartTooltip labelFormatter={(e) => budgetRows.find((r) => r.emoji === e)?.name} />} cursor={{ fill: '#6366F1', fillOpacity: 0.06 }} />
                  <Bar dataKey="planned" name="מתוכנן" fill="#CBD5E1" radius={[5, 5, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="actual" name="בפועל" radius={[5, 5, 0, 0]} maxBarSize={18}>
                    {budgetRows.map((r) => <Cell key={r.id} fill={r.over ? '#FB7185' : r.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-10 text-center text-sm text-slate-500">לא הוגדר תקציב לתקופה זו. הגדירו בלשונית "תקציב ומטרות".</p>}
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500"><span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-slate-300" />מתוכנן</span><span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-emerald-500" />בפועל (בצבע הקטגוריה)</span><span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-rose-400" />חריגה</span></div>
        </Card>
      </div>

      {/* דונאט + טבלה */}
      <Card title="התפלגות הוצאות" icon={ChartPie} subtitle="לחצו על פלח כדי לסנן את העסקאות למטה">
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="relative mx-auto h-72 max-w-sm">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={donut} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="92%" paddingAngle={2} cornerRadius={6} stroke="none" animationDuration={900}
                    onClick={(d) => setSelCat((s) => (s === d.id || s === d?.payload?.id ? null : d.id || d?.payload?.id))} className="cursor-pointer">
                    {donut.map((d) => <Cell key={d.id} fill={d.fill} opacity={!selCat || selCat === d.id ? 1 : 0.25} stroke={selCat === d.id ? d.fill : 'none'} strokeWidth={selCat === d.id ? 6 : 0} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="privacy-chart-center pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xs text-slate-500">{selCat ? cats.get(selCat).name : 'סך ההוצאות'}</span>
                <Money className="text-2xl font-black text-slate-900 dark:text-white" value={selCat ? cur.byCat[selCat] : cur.expense} />
                {selCat && <span className="num text-xs text-slate-500">{Math.round(((cur.byCat[selCat] || 0) / cur.expense) * 100)}%</span>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {donut.map((d) => (
                <button key={d.id} onClick={() => setSelCat((s) => (s === d.id ? null : d.id))}
                  className={cx('flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold transition cursor-pointer', selCat === d.id ? 'border-transparent text-white' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300', selCat && selCat !== d.id && 'opacity-50')}
                  style={selCat === d.id ? { background: d.fill } : {}}>
                  <span className="h-2 w-2 rounded-full" style={{ background: d.fill }} />{d.name}
                </button>
              ))}
            </div>
          </div>
          <div className="lg:col-span-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{selCat ? `עסקאות ב${cats.get(selCat).name}` : 'כל ההוצאות בתקופה'} <span className="font-normal text-slate-400">({tableTx.length})</span></span>
              {selCat && <button onClick={() => setSelCat(null)} className="flex items-center gap-1 text-xs font-bold text-indigo-600 cursor-pointer dark:text-indigo-400"><X size={14} />ניקוי סינון</button>}
            </div>
            <TxTable transactions={tableTx} compact maxHeight={360} />
          </div>
        </div>
      </Card>

      {/* מגמות לפי קטגוריה */}
      <Card title="מגמות לפי קטגוריה" icon={Layers} subtitle="6 החודשים האחרונים · לחצו על קטגוריה כדי להציג/להסתיר"
        action={<Segmented size="sm" value={trendMode} onChange={setTrendMode} options={[{ value: 'stack', label: 'מוערם' }, { value: 'line', label: 'קווי' }]} />}>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {topCats.map((c) => (
            <button key={c.id} onClick={() => setHidden((h) => { const n = new Set(h); n.has(c.id) ? n.delete(c.id) : n.add(c.id); return n })}
              className={cx('flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer', hidden.has(c.id) ? 'bg-slate-100 text-slate-400 line-through dark:bg-slate-800' : 'text-white')}
              style={hidden.has(c.id) ? {} : { background: c.color }}>{c.emoji} {c.name}</button>
          ))}
        </div>
        <div className="h-80">
          <ResponsiveContainer>
            {trendMode === 'stack' ? (
              <BarChart data={trendData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid {...grid} />
                <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} reversed />
                <YAxis orientation="right" tick={axis} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
                <Tooltip content={<ChartTooltip hideZero />} cursor={{ fill: '#6366F1', fillOpacity: 0.06 }} />
                {topCats.filter((c) => !hidden.has(c.id)).map((c, i, arr) => (
                  <Bar key={c.id} dataKey={c.id} name={`${c.emoji} ${c.name}`} stackId="a" fill={c.color} maxBarSize={56} radius={i === arr.length - 1 ? [8, 8, 0, 0] : 0} animationDuration={800 + i * 60} />
                ))}
              </BarChart>
            ) : (
              <LineChart data={trendData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid {...grid} />
                <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} reversed />
                <YAxis orientation="right" tick={axis} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
                <Tooltip content={<ChartTooltip hideZero />} />
                {topCats.filter((c) => !hidden.has(c.id)).map((c) => (
                  <Line key={c.id} type="monotone" dataKey={c.id} name={`${c.emoji} ${c.name}`} stroke={c.color} strokeWidth={2.5} dot={{ r: 3, fill: c.color }} activeDot={{ r: 5 }} />
                ))}
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}
