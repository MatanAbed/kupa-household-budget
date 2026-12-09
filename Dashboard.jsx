import { useEffect, useMemo } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area, XAxis } from 'recharts'
import { TrendingUp, TrendingDown, Flame, Lightbulb, ListChecks, PiggyBank, Wallet, ArrowLeft, Target, CircleCheck, Circle, Sparkles, Info } from 'lucide-react'
import { useStore, useCategories } from '../lib/store'
import { useData } from '../lib/useData'
import { Card, Money, Badge, MonthPicker, Ring, Segmented, Progress, ChartTooltip, cx, celebrate, periodLabel, CatIcon } from '../components/ui'
import { buildInsights } from '../lib/insights'
import { useAnomalies } from '../components/AnomalyPanel'
import { checklistStatus } from '../lib/checklist'
import { fmt, monthLabel, currentMonth, monthShort, addMonths } from '../lib/format'

export function OneTimeSwitch() {
  const { ui, setUi } = useStore()
  return (
    <Segmented size="sm" value={ui.includeOneTime ? 'all' : 'cur'} onChange={(v) => setUi((u) => ({ ...u, includeOneTime: v === 'all' }))}
      options={[{ value: 'cur', label: '🔁 מאזן שוטף בלבד' }, { value: 'all', label: '📦 כולל חד-פעמיות' }]} />
  )
}

function humanText(net, savingsRate, target, change) {
  if (net > 0 && savingsRate >= target) return 'וואו! חסכתם מעל היעד. ככה בונים עתיד 🚀'
  if (net > 0 && change > 0) return 'סיימתם ברווח ואפילו השתפרתם מהחודש הקודם 💪'
  if (net > 0) return 'סגרתם ברווח — כל שקל שנשאר בקופה הוא ניצחון 🌱'
  if (net === 0) return 'עדיין אין מספיק נתונים לתקופה הזו'
  return 'חודש מאתגר — זה קורה. בואו נראה איפה אפשר להתאזן 🤝'
}

export default function Dashboard({ go }) {
  const { state, ui, update, setUi } = useStore()
  const cats = useCategories()
  const data = useData()
  const { cur, prev, streak } = data
  const target = state.settings.savingsTargetPct || 20
  const change = prev.net !== 0 ? ((cur.net - prev.net) / Math.abs(prev.net)) * 100 : null
  const anomalies = useAnomalies()
  const insights = useMemo(() => {
    const base = buildInsights(state, data, cats, ui)
    const a = anomalies.slice(0, 2).map((x) => ({ kind: 'warn', emoji: x.emoji, title: x.title, text: x.text, score: 85 }))
    return [...a, ...base].sort((p, q) => q.score - p.score)
  }, [state, data, cats, ui, anomalies])
  const isMonth = ui.view === 'month'
  const tasks = isMonth ? checklistStatus(state, ui.month) : []
  const doneCount = tasks.filter((t) => t.done).length

  // הכנסות לפי בן/בת זוג
  const byPartner = state.settings.partners.map((p) => ({
    ...p, amount: data.items.filter((i) => i.type === 'income' && data.months.includes(i.month) && i.tx.partnerId === p.id).reduce((s, i) => s + i.amount, 0),
  }))

  // קונפטי: חודש קודם שנסגר ברווח (פעם אחת)
  useEffect(() => {
    const pm = addMonths(currentMonth(), -1)
    if (isMonth && ui.month === pm && cur.net > 0 && !state.celebrated?.[pm]) {
      const t = setTimeout(() => { celebrate(); update((s) => ({ ...s, celebrated: { ...s.celebrated, [pm]: true } })) }, 600)
      return () => clearTimeout(t)
    }
  }, [ui.month, isMonth, cur.net]) // eslint-disable-line

  const toggleTask = (t) => {
    const nextDone = !t.done
    update((s) => ({ ...s, checklist: { ...s.checklist, [ui.month]: { ...(s.checklist[ui.month] || {}), [t.id]: nextDone } } }))
    if (nextDone && doneCount + 1 === tasks.length && cur.net > 0) setTimeout(celebrate, 150)
  }

  const donut = Object.entries(cur.byCat).filter(([id, v]) => cats.get(id).type === 'expense' && v > 0)
    .map(([id, v]) => ({ id, name: cats.get(id).name, value: v, fill: cats.get(id).color, emoji: cats.get(id).emoji })).sort((a, b) => b.value - a.value)
  const budget = isMonth ? state.budgets[ui.month] || {} : {}
  const budgetMonths = data.months.filter((m) => m <= currentMonth() && Object.keys(state.budgets[m] || {}).length)
  const budgetTotal = budgetMonths.reduce((sum, m) => sum + Object.values(state.budgets[m] || {}).reduce((a, b) => a + (Number(b) || 0), 0), 0)
  const year = Number(ui.month.slice(0, 4)); const nowY = new Date().getFullYear()
  const daysInPeriod = isMonth
    ? (ui.month === currentMonth() ? new Date().getDate() : new Date(year, Number(ui.month.slice(5)), 0).getDate())
    : (() => {
        const fm = data.firstMonth && data.firstMonth.slice(0, 4) === String(year) ? data.firstMonth : `${year}-01`
        const start = new Date(year, Number(fm.slice(5)) - 1, 1)
        const end = year === nowY ? new Date() : new Date(year, 11, 31)
        return Math.ceil((end - start) / 86400000)
      })()
  const positive = cur.net >= 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthPicker />
        <OneTimeSwitch />
      </div>

      {state.settings.sample && (
        <div className="fade-up flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-sm text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
          <span className="flex items-center gap-2"><Info size={16} /> אתם צופים בנתוני דוגמה כדי להתרשם מכל הגרפים. כשתהיו מוכנים — אפסו והתחילו עם הנתונים שלכם.</span>
          <button onClick={() => go('settings')} className="font-bold underline cursor-pointer">להגדרות ואיפוס</button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {/* כרטיס מאזן ראשי */}
        <section className={cx('fade-up relative overflow-hidden rounded-3xl p-6 text-white shadow-xl lg:col-span-2',
          positive ? 'bg-gradient-to-br from-emerald-500 via-teal-500 to-indigo-600 shadow-teal-500/25' : 'bg-gradient-to-br from-rose-400 via-orange-400 to-amber-400 shadow-rose-400/25')}>
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white/85">{positive ? 'הרווחנו' : 'הפסדנו'} ב{periodLabel(ui)} · {ui.includeOneTime ? 'כולל חד-פעמיות' : 'שוטף בלבד'}</span>
              {change != null && isFinite(change) && (
                <span className={cx('num rounded-full px-2.5 py-1 text-xs font-bold backdrop-blur', change >= 0 ? 'bg-white/25' : 'bg-rose-900/25')}>
                  {change >= 0 ? '▲' : '▼'} {Math.abs(Math.round(change))}% לעומת {isMonth ? 'חודש קודם' : 'שנה קודמת'}
                </span>
              )}
            </div>
            <div className="mt-3 text-5xl font-black tracking-tight sm:text-6xl"><Money value={cur.net} signed /></div>
            <p className="mt-2 text-[15px] font-medium text-white/90">{humanText(cur.net, cur.savingsRate, target, cur.net - prev.net)}</p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MiniStat label="הכנסות נטו" value={cur.income} icon={TrendingUp} />
              <MiniStat label="הוצאות בפועל" value={cur.expense} icon={TrendingDown} />
              {byPartner.map((p) => <MiniStat key={p.id} label={`משכורת ${p.name}`} value={p.amount} icon={Wallet} />)}
            </div>
            {!ui.includeOneTime && (() => {
              const oneTime = data.allItems.filter((i) => i.oneTime && i.type === 'expense' && data.months.includes(i.month)).reduce((s, i) => s + i.amount, 0)
              return oneTime > 0 ? <p className="mt-4 text-xs text-white/80">📦 לא כולל <Money value={oneTime} /> בהוצאות חד-פעמיות / מעבר דירה בתקופה זו</p> : null
            })()}
          </div>
        </section>

        {/* מד אחוז חיסכון */}
        <Card title="אחוז החיסכון" icon={PiggyBank} subtitle={`יעד: ${target}% מההכנסות`}>
          <div className="flex flex-col items-center">
            <Ring value={cur.savingsRate} target={target} size={170} stroke={16}>
              <div className="num text-4xl font-black text-slate-900 dark:text-white">{Math.round(cur.savingsRate)}%</div>
              <div className="text-xs text-slate-500">מההכנסות נחסך</div>
            </Ring>
            <div className="mt-4 w-full rounded-xl bg-slate-50 p-3 text-center text-sm dark:bg-slate-800/60">
              {cur.savingsRate >= target
                ? <span className="font-semibold text-emerald-600 dark:text-emerald-400">🎉 עברתם את היעד ב-{Math.round(cur.savingsRate - target)}%</span>
                : <span className="text-slate-600 dark:text-slate-300">חסרים <Money className="font-bold" value={Math.max(0, (target / 100) * cur.income - cur.net)} /> כדי להגיע ליעד</span>}
            </div>
          </div>
        </Card>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi color="#F59E0B" icon={Flame} label="רצף חודשי רווח" value={<span className="num">{streak} {streak === 1 ? 'חודש' : 'חודשים'}</span>} sub={streak >= 3 ? 'רצף מרשים! 🔥' : streak > 0 ? 'ממשיכים ככה' : 'מתחילים רצף חדש'} />
        <Kpi color="#6366F1" icon={Target} label="ניצול תקציב" value={budgetTotal ? <span className="num">{Math.round((cur.expense / budgetTotal) * 100)}%</span> : '—'} sub={budgetTotal ? <>מתוך <Money value={budgetTotal} />{!isMonth && ` · ${budgetMonths.length} חודשים`}</> : 'לא הוגדר תקציב'} progress={budgetTotal ? [cur.expense, budgetTotal] : null} />
        <Kpi color="#FB7185" icon={TrendingDown} label="ממוצע הוצאה יומית" value={<Money value={cur.expense / Math.max(1, daysInPeriod)} />} sub="כולל חשבונות קבועים" />
        <Kpi color="#14B8A6" icon={PiggyBank} label="חסכונות במטרות" value={<Money value={state.goals.reduce((s, g) => s + Number(g.saved || 0), 0)} />} sub={`${state.goals.length} מטרות פעילות`} onClick={() => go('planning')} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* תובנות */}
        <Card title="תובנות חכמות" icon={Lightbulb} className="lg:col-span-2" subtitle="מתעדכן אוטומטית לפי הנתונים שלכם" action={anomalies.length > 0 && <button onClick={() => go('transactions')} className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-200 cursor-pointer">🛡️ {anomalies.length} חריגות לבדיקה <ArrowLeft size={13} /></button>}>
          {insights.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {insights.slice(0, 6).map((ins, i) => (
                <div key={i} style={{ animationDelay: `${i * 60}ms` }} className={cx('fade-up flex gap-3 rounded-2xl border p-3.5',
                  ins.kind === 'warn' ? 'border-amber-200 bg-amber-50/60 dark:border-amber-500/25 dark:bg-amber-500/10' : ins.kind === 'good' ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/25 dark:bg-emerald-500/10' : 'border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/40')}>
                  <div className="text-2xl">{ins.emoji}</div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{ins.title}</div>
                    <div className="mt-0.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300"><span className="money">{ins.text}</span></div>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">אין עדיין מספיק נתונים לתובנות. הוסיפו עסקאות או העלו קבצים ✨</p>}
        </Card>

        {/* צ'ק-ליסט */}
        {isMonth ? (
          <Card title="סגירת חודש וחשבונות" icon={ListChecks} subtitle={`${doneCount}/${tasks.length} הושלמו · ${monthLabel(ui.month)}`}>
            <Progress value={doneCount} max={tasks.length} color="#10B981" className="mb-3" />
            <ul className="space-y-1.5">
              {tasks.map((t) => (
                <li key={t.id}>
                  <button onClick={() => toggleTask(t)} className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-right transition hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer">
                    {t.done ? <CircleCheck size={20} className="shrink-0 text-emerald-500" /> : <Circle size={20} className="shrink-0 text-slate-300 dark:text-slate-600" />}
                    <span className="text-base">{t.emoji}</span>
                    <span className={cx('flex-1 text-sm', t.done ? 'text-slate-500 line-through decoration-slate-300 dark:text-slate-400' : 'font-semibold text-slate-700 dark:text-slate-200')}>{t.label}</span>
                    {t.notNeeded && !t.manual ? <Badge color="slate">לא החודש</Badge>
                      : t.done ? <Badge color="green">{t.kind === 'category' ? 'שולם' : 'בוצע'}</Badge>
                      : <Badge color="amber">{t.kind === 'category' ? 'ממתין לתשלום' : 'ממתין'}</Badge>}
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-slate-400">✨ מסומן אוטומטית כשמזוהה עסקה מתאימה. לחיצה משנה ידנית.</p>
          </Card>
        ) : (
          <Card title="סיכום שנתי" icon={Sparkles}>
            <div className="space-y-2">
              {data.seriesYear.filter((r) => r.income || r.expense).map((r) => (
                <div key={r.month} className="flex items-center justify-between rounded-xl px-2 py-1.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <button className="font-semibold text-slate-700 hover:text-indigo-600 dark:text-slate-200 cursor-pointer" onClick={() => setUi((u) => ({ ...u, view: 'month', month: r.month }))}>{monthLabel(r.month)}</button>
                  <Money value={r.net} signed className={r.net >= 0 ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'font-bold text-rose-500'} />
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card title="לאן הלך הכסף" icon={Wallet} className="lg:col-span-2" action={<button onClick={() => go('charts')} className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer">לכל הגרפים <ArrowLeft size={14} /></button>}>
          {donut.length ? (
            <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
              <div className="relative h-44 w-44 shrink-0">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={donut} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={2} cornerRadius={5} stroke="none">
                      {donut.map((d) => <Cell key={d.id} fill={d.fill} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-[11px] text-slate-500">סה״כ</span><Money className="text-lg font-black dark:text-white" value={cur.expense} /></div>
              </div>
              <ul className="w-full space-y-1.5">
                {donut.slice(0, 6).map((d) => (
                  <li key={d.id} className="flex items-center gap-2 text-sm">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.fill }} />
                    <span className="flex-1 truncate text-slate-600 dark:text-slate-300">{d.emoji} {d.name}</span>
                    <Money className="font-semibold text-slate-800 dark:text-slate-100" value={d.value} />
                  </li>
                ))}
              </ul>
            </div>
          ) : <p className="text-sm text-slate-500">אין הוצאות בתקופה זו.</p>}
        </Card>

        <Card title="מגמת רווח 6 חודשים" icon={TrendingUp} className="lg:col-span-3" subtitle="כמה נשאר בקופה בכל חודש">
          <div className="h-44">
            <ResponsiveContainer>
              <AreaChart data={data.series6.map((r) => ({ ...r, label: monthShort(r.month) }))} margin={{ top: 10, right: 5, left: 5, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashNet" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10B981" stopOpacity={0.45} /><stop offset="100%" stopColor="#10B981" stopOpacity={0} /></linearGradient>
                </defs>
                <XAxis dataKey="label" hide reversed />
                <Tooltip content={<ChartTooltip labelFormatter={(l) => l} />} />
                <Area type="monotone" dataKey="net" name="רווח / הפסד" stroke="#10B981" strokeWidth={3} fill="url(#dashNet)" dot={{ r: 4, fill: '#10B981', strokeWidth: 0 }} activeDot={{ r: 6 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-6 gap-1 text-center text-[11px]">
            {data.series6.map((r) => (
              <div key={r.month}>
                <div className="text-slate-400">{monthShort(r.month)}</div>
                <div className={cx('money num font-bold', r.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500')}>{r.net >= 0 ? '+' : '−'}{Math.abs(Math.round(r.net / 100) / 10)}K</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {isMonth && budgetTotal > 0 && (
        <Card title="התקציב שלנו החודש" icon={Target} action={<button onClick={() => go('planning')} className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer">לעריכת התקציב <ArrowLeft size={14} /></button>}>
          <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(budget).filter(([, b]) => b > 0).sort((a, b) => (cur.byCat[b[0]] || 0) / b[1] - (cur.byCat[a[0]] || 0) / a[1]).slice(0, 9).map(([cid, b]) => {
              const c = cats.get(cid); const spent = cur.byCat[cid] || 0
              return (
                <div key={cid} className="flex items-center gap-3">
                  <CatIcon cat={c} size={34} />
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{c.name}</span>
                      <span className={cx('num', spent > b ? 'font-bold text-rose-500' : 'text-slate-500')}><Money value={spent} /> / <Money value={b} /></span>
                    </div>
                    <Progress value={spent} max={b} color={c.color} over={spent > b} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}

function MiniStat({ label, value, icon: Icon }) {
  return (
    <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
      <div className="flex items-center gap-1.5 text-xs text-white/80"><Icon size={14} />{label}</div>
      <Money className="mt-1 text-lg font-extrabold" value={value} />
    </div>
  )
}

function Kpi({ icon: Icon, label, value, sub, color, progress, onClick }) {
  return (
    <button onClick={onClick} className={cx('fade-up rounded-2xl border border-slate-200/80 bg-white p-4 text-right shadow-sm transition dark:border-slate-800 dark:bg-slate-900/70', onClick ? 'hover:-translate-y-0.5 hover:shadow-md cursor-pointer' : 'cursor-default')}>
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: color + '22', color }}><Icon size={17} /></span>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <div className="mt-2.5 text-2xl font-black text-slate-900 dark:text-white">{value}</div>
      {progress && <Progress value={progress[0]} max={progress[1]} color={color} className="mt-2" height={6} over={progress[0] > progress[1]} />}
      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</div>
    </button>
  )
}
