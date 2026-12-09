import { useMemo, useState } from 'react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Legend } from 'recharts'
import { Target, Repeat, PiggyBank, Calculator, Copy, Wand2, Plus, Trash2, Pencil, HandCoins, CalendarClock, Sparkles } from 'lucide-react'
import { useStore, useCategories } from '../lib/store'
import { Card, Segmented, Money, Progress, Button, Input, Select, Field, Toggle, Modal, Ring, CatIcon, Badge, ChartTooltip, cx, celebrate, Empty } from '../components/ui'
import { effectiveItems, summarize, average } from '../lib/calc'
import { addMonths, currentMonth, monthLabel, monthShort, METHODS, fmt, fmtShort, uid, daysUntil, monthDiff, fmtDate } from '../lib/format'
import { COLOR_CHOICES } from '../lib/categories'

export default function Planning() {
  const [tab, setTab] = useState('budget')
  return (
    <div className="space-y-5">
      <div className="scroll-thin -mx-1 overflow-x-auto px-1">
        <Segmented value={tab} onChange={setTab} options={[
          { value: 'budget', label: '🎯 תקציב חודשי' }, { value: 'recurring', label: '🔁 הוצאות קבועות' },
          { value: 'goals', label: '🐷 המטרות שלנו' }, { value: 'sim', label: '🧪 סימולטור "מה אם?"' }]} />
      </div>
      {tab === 'budget' && <BudgetTab />}
      {tab === 'recurring' && <RecurringTab />}
      {tab === 'goals' && <GoalsTab />}
      {tab === 'sim' && <Simulator />}
    </div>
  )
}

/* ---------------- תקציב ---------------- */
function BudgetTab() {
  const { state, update, toast, ui, setUi, setSettings } = useStore()
  const cats = useCategories()
  const month = ui.month
  const budget = state.budgets[month] || {}
  const items = useMemo(() => effectiveItems(state.transactions, { spread: state.settings.spreadBimonthly, includeOneTime: ui.includeOneTime }), [state.transactions, state.settings.spreadBimonthly, ui.includeOneTime])
  const spent = summarize(items, [month]).byCat
  const setB = (cid, v) => update((s) => ({ ...s, budgets: { ...s.budgets, [month]: { ...(s.budgets[month] || {}), [cid]: Number(v) || 0 } } }))
  const copyPrev = () => {
    const prev = state.budgets[addMonths(month, -1)]
    if (!prev) return toast('אין תקציב בחודש הקודם', 'err')
    update((s) => ({ ...s, budgets: { ...s.budgets, [month]: { ...prev } } })); toast('התקציב הועתק מהחודש הקודם ✓')
  }
  const fromAvg = () => {
    const avg = {}
    cats.expense.forEach((c) => { const v = average([1, 2, 3].map((i) => summarize(items, [addMonths(month, -i)]).byCat[c.id] || 0)); if (v > 0) avg[c.id] = Math.ceil(v / 50) * 50 })
    update((s) => ({ ...s, budgets: { ...s.budgets, [month]: avg } })); toast('התקציב מולא לפי ממוצע 3 חודשים ✨')
  }
  const total = Object.values(budget).reduce((a, b) => a + (Number(b) || 0), 0)
  const totalSpent = cats.expense.reduce((s, c) => s + (budget[c.id] > 0 ? spent[c.id] || 0 : 0), 0)

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button onClick={() => setUi((u) => ({ ...u, month: addMonths(month, -1) }))} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">→</button>
            <span className="text-lg font-extrabold text-slate-900 dark:text-white">{monthLabel(month)}</span>
            <button onClick={() => setUi((u) => ({ ...u, month: addMonths(month, 1) }))} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">←</button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" size="sm" onClick={copyPrev}><Copy size={15} />העתק תקציב מהחודש הקודם</Button>
            <Button variant="outline" size="sm" onClick={fromAvg}><Wand2 size={15} />מלא לפי ממוצע</Button>
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-indigo-50 p-4 dark:bg-indigo-500/10"><div className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">סה״כ תקציב</div><Money className="text-2xl font-black text-indigo-900 dark:text-white" value={total} /></div>
          <div className="rounded-2xl bg-violet-50 p-4 dark:bg-violet-500/10"><div className="text-xs font-semibold text-violet-600 dark:text-violet-300">נוצל עד כה</div><Money className="text-2xl font-black text-violet-900 dark:text-white" value={totalSpent} /><Progress className="mt-2" value={totalSpent} max={total} color="#8B5CF6" over={totalSpent > total} /></div>
          <div className="rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-500/10">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">יעד חיסכון חודשי (% מההכנסות)</div>
            <div className="mt-1 flex items-center gap-2"><input type="range" min="0" max="60" value={state.settings.savingsTargetPct} onChange={(e) => setSettings({ savingsTargetPct: Number(e.target.value) })} className="flex-1" /><span className="num w-12 text-xl font-black text-emerald-800 dark:text-white">{state.settings.savingsTargetPct}%</span></div>
          </div>
        </div>
      </Card>
      <Card title="יעד לכל קטגוריה" icon={Target} subtitle="הקלידו סכום — הפס מתמלא לפי ההוצאה בפועל">
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          {cats.expense.map((c) => {
            const b = Number(budget[c.id]) || 0; const s = spent[c.id] || 0
            return (
              <div key={c.id} className="flex items-center gap-3">
                <CatIcon cat={c} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{c.name}</span>
                    <span className="text-xs text-slate-500">{b > 0 ? (s > b ? <span className="font-bold text-rose-500">חריגה <Money value={s - b} /></span> : <>נותרו <Money value={b - s} /></>) : <>הוצא <Money value={s} /></>}</span>
                  </div>
                  <Progress value={s} max={b || 1} color={c.color} over={b > 0 && s > b} height={9} />
                </div>
                <div className="relative w-28 shrink-0">
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">₪</span>
                  <Input className="money h-9 pr-6 text-left" inputMode="numeric" value={b || ''} placeholder="0" onChange={(e) => setB(c.id, e.target.value.replace(/[^\d]/g, ''))} />
                </div>
              </div>
            )
          })}
        </div>
      </Card>
    </>
  )
}

/* ---------------- הוצאות קבועות ---------------- */
function RecurringTab() {
  const { state, update, runRecurring, toast, setSettings, ask } = useStore()
  const cats = useCategories()
  const [edit, setEdit] = useState(null)
  const list = state.recurring || []
  const monthlyTotal = list.filter((r) => r.active && r.type !== 'income').reduce((s, r) => s + (r.frequency === 'bimonthly' ? r.amount / 2 : Number(r.amount)), 0)
  const save = (r) => {
    update((s) => ({ ...s, recurring: s.recurring.some((x) => x.id === r.id) ? s.recurring.map((x) => (x.id === r.id ? r : x)) : [...s.recurring, r] }))
    setTimeout(runRecurring, 0); setEdit(null); toast('ההוצאה הקבועה נשמרה ✓')
  }
  const del = async (id) => { if (await ask('למחוק את ההוצאה הקבועה? (עסקאות שכבר נוצרו יישארו בטבלת העסקאות)', 'מחיקה')) update((s) => ({ ...s, recurring: s.recurring.filter((x) => x.id !== id) })) }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm text-slate-500">עלות חודשית ממוצעת של הקבועות</div>
              <Money className="text-3xl font-black text-slate-900 dark:text-white" value={monthlyTotal} />
              <div className="text-xs text-slate-400">≈ <Money value={monthlyTotal * 12} /> בשנה</div>
            </div>
            <Button onClick={() => setEdit({ id: uid(), name: '', amount: '', categoryId: 'rent', frequency: 'monthly', day: 1, startMonth: currentMonth(), method: 'standing', active: true, type: 'expense' })}><Plus size={16} />הוצאה קבועה חדשה</Button>
          </div>
        </Card>
        <Card>
          <Toggle checked={state.settings.spreadBimonthly} onChange={(v) => setSettings({ spreadBimonthly: v })} label="פריסת חשבונות דו-חודשיים" />
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">חשמל, מים וארנונה מגיעים פעם בחודשיים. כשהאפשרות פעילה, כל חשבון דו-חודשי נפרס חצי-חצי על שני החודשים שהוא מכסה — כדי שלא ייווצר עיוות של "חודש רווח / חודש הפסד".</p>
        </Card>
      </div>
      <Card title="ההוצאות הקבועות שלנו" icon={Repeat} subtitle="מתווספות אוטומטית לעסקאות בכל חודש ביום שנקבע">
        {list.length ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.map((r) => {
              const c = cats.get(r.categoryId)
              return (
                <div key={r.id} className={cx('flex items-center gap-3 py-3', !r.active && 'opacity-50')}>
                  <CatIcon cat={c} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-800 dark:text-slate-100">{r.name}</div>
                    <div className="mt-0.5 flex flex-wrap gap-1.5 text-[11px] text-slate-500">
                      <Badge color={r.frequency === 'bimonthly' ? 'violet' : 'indigo'}>{r.frequency === 'bimonthly' ? 'דו-חודשי' : 'חודשי'}</Badge>
                      <span>ב-{r.day} לחודש · {METHODS[r.method]?.emoji} {METHODS[r.method]?.label} · מ{monthLabel(r.startMonth)}</span>
                    </div>
                  </div>
                  <Money value={r.amount} decimals className="font-bold text-slate-800 dark:text-white" />
                  <Toggle checked={r.active} onChange={(v) => update((s) => ({ ...s, recurring: s.recurring.map((x) => x.id === r.id ? { ...x, active: v } : x) }))} />
                  <button onClick={() => setEdit({ ...r })} className="p-1.5 text-slate-400 hover:text-indigo-600 cursor-pointer"><Pencil size={16} /></button>
                  <button onClick={() => del(r.id)} className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"><Trash2 size={16} /></button>
                </div>
              )
            })}
          </div>
        ) : <Empty emoji="🔁" title="עוד אין הוצאות קבועות" text="הוסיפו שכירות, ארנונה, ועד בית, אינטרנט ומנויים — והם ייכנסו אוטומטית כל חודש." />}
      </Card>
      {edit && (
        <Modal open onClose={() => setEdit(null)} title={list.some((x) => x.id === edit.id) ? 'עריכת הוצאה קבועה' : 'הוצאה קבועה חדשה'}
          footer={<Button className="w-full" onClick={() => { if (!edit.name || !Number(edit.amount)) return toast('נא למלא שם וסכום', 'err'); save({ ...edit, amount: Number(edit.amount), day: Number(edit.day) || 1 }) }}>שמירה</Button>}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="שם" className="col-span-2"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="למשל: שכר דירה" /></Field>
            <Field label="סכום (₪)"><Input inputMode="decimal" value={edit.amount} onChange={(e) => setEdit({ ...edit, amount: e.target.value })} /></Field>
            <Field label="קטגוריה"><Select value={edit.categoryId} onChange={(e) => setEdit({ ...edit, categoryId: e.target.value })}>{cats.expense.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}</Select></Field>
            <Field label="תדירות"><Select value={edit.frequency} onChange={(e) => setEdit({ ...edit, frequency: e.target.value })}><option value="monthly">כל חודש</option><option value="bimonthly">פעם בחודשיים</option></Select></Field>
            <Field label="יום חיוב בחודש"><Input type="number" min="1" max="31" value={edit.day} onChange={(e) => setEdit({ ...edit, day: e.target.value })} /></Field>
            <Field label="החל מחודש"><Input type="month" value={edit.startMonth} onChange={(e) => setEdit({ ...edit, startMonth: e.target.value })} /></Field>
            <Field label="אמצעי תשלום"><Select value={edit.method} onChange={(e) => setEdit({ ...edit, method: e.target.value })}>{Object.entries(METHODS).map(([k, m]) => <option key={k} value={k}>{m.emoji} {m.label}</option>)}</Select></Field>
          </div>
          <p className="mt-3 text-xs text-slate-500">💡 עסקאות ייווצרו אוטומטית מחודש ההתחלה ועד היום (כל עסקה פעם אחת בלבד).</p>
        </Modal>
      )}
    </>
  )
}

/* ---------------- מטרות ---------------- */
function GoalsTab() {
  const { state, update, toast, ui, ask } = useStore()
  const [edit, setEdit] = useState(null)
  const [alloc, setAlloc] = useState(null)
  const items = useMemo(() => effectiveItems(state.transactions, { spread: state.settings.spreadBimonthly, includeOneTime: true }), [state.transactions, state.settings.spreadBimonthly])
  const netThisMonth = summarize(items, [ui.month]).net
  const netPrevMonth = summarize(items, [addMonths(currentMonth(), -1)]).net
  const allocated = state.goals.reduce((s, g) => s + Number(g.saved || 0), 0)

  const saveGoal = (g) => { update((s) => ({ ...s, goals: s.goals.some((x) => x.id === g.id) ? s.goals.map((x) => x.id === g.id ? g : x) : [...s.goals, g] })); setEdit(null); toast('המטרה נשמרה 🎯') }
  const doAlloc = (goalId, amount) => {
    const g = state.goals.find((x) => x.id === goalId)
    const newSaved = Math.max(0, Number(g.saved) + amount)
    update((s) => ({ ...s, goals: s.goals.map((x) => x.id === goalId ? { ...x, saved: newSaved, history: [...(x.history || []), { date: new Date().toISOString().slice(0, 10), amount }] } : x) }))
    if (newSaved >= g.target && g.saved < g.target) { celebrate(); toast(`השגתם את המטרה "${g.name}"! 🎉`) } else toast(`הוקצו ${fmt(amount)} ל${g.name}`)
    setAlloc(null)
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm text-slate-500">סה״כ חסכנו במטרות</div>
              <Money className="text-3xl font-black text-slate-900 dark:text-white" value={allocated} />
              <div className="text-xs text-slate-400">רווח החודש הקודם: <Money value={netPrevMonth} signed className={netPrevMonth >= 0 ? 'text-emerald-600' : 'text-rose-500'} /> — אפשר להקצות ממנו למטרות</div>
            </div>
            <Button onClick={() => setEdit({ id: uid(), name: '', emoji: '🎯', target: '', saved: 0, color: COLOR_CHOICES[state.goals.length % COLOR_CHOICES.length], deadline: '' })}><Plus size={16} />מטרה חדשה</Button>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="text-4xl">🤝</div>
            <p className="text-sm text-slate-600 dark:text-slate-300">מטרות משותפות נותנות לכל שקל שנחסך משמעות. הקצו כסף מהרווח החודשי בלחיצה על <b>"הפקדה"</b>.</p>
          </div>
        </Card>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {state.goals.map((g, i) => {
          const p = g.target > 0 ? (g.saved / g.target) * 100 : 0
          const left = Math.max(0, g.target - g.saved)
          const dl = g.deadline ? monthDiff(currentMonth(), g.deadline.slice(0, 7)) : null
          const perMonth = dl > 0 ? left / dl : null
          const recentDeposits = (g.history || []).filter((h) => h.date >= `${addMonths(currentMonth(), -3)}-01`).reduce((s, h) => s + h.amount, 0)
          const pace = (g.history || []).length ? recentDeposits / 3 : null
          const onTrack = perMonth && pace != null ? pace >= perMonth * 0.95 : null
          return (
            <Card key={g.id} style={{ animationDelay: `${i * 70}ms` }} className="relative overflow-hidden">
              <div className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full opacity-20 blur-2xl" style={{ background: g.color }} />
              <div className="relative flex items-center gap-4">
                <Ring value={p} size={104} stroke={11} color={g.color}>
                  <div className="text-3xl">{g.emoji}</div>
                </Ring>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-base font-extrabold text-slate-900 dark:text-white">{g.name}</h4>
                    {p >= 100 && <Badge color="green">הושג! 🎉</Badge>}
                  </div>
                  <div className="mt-1 text-sm"><Money className="font-bold text-slate-800 dark:text-white" value={g.saved} /> <span className="text-slate-400">מתוך</span> <Money className="text-slate-500" value={g.target} /></div>
                  <div className="num mt-0.5 text-2xl font-black" style={{ color: g.color }}>{Math.round(p)}%</div>
                </div>
              </div>
              <Progress className="mt-4" value={g.saved} max={g.target} color={g.color} height={10} />
              <div className="mt-2 flex flex-wrap justify-between gap-1 text-xs text-slate-500">
                <span>{left > 0 ? <>נותרו <Money value={left} /></> : 'המטרה הושגה'}</span>
                {g.deadline && <span className="flex items-center gap-1"><CalendarClock size={12} />{fmtDate(g.deadline)}{perMonth ? <> · <Money value={perMonth} />/חודש</> : null}</span>}
              </div>
              {left > 0 && (
                <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60">
                  {perMonth ? <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-slate-600 dark:text-slate-300">כדי להגיע ביעד צריך <Money value={perMonth} className="font-bold text-slate-900 dark:text-white" /> בחודש ({dl} ח׳)</span>
                    {onTrack != null && <Badge color={onTrack ? 'green' : 'coral'}>{onTrack ? '✓ בקצב' : 'מאחורי הקצב'}</Badge>}
                  </div> : dl != null && dl <= 0 ? <span className="font-semibold text-rose-500">תאריך היעד עבר — עדכנו תאריך חדש</span> : <span className="text-slate-500">💡 הוסיפו תאריך יעד ונחשב כמה צריך לחסוך בכל חודש</span>}
                  {pace != null && <div className="mt-1 text-slate-500">קצב ההפקדות ב-3 החודשים האחרונים: <Money value={pace} />/חודש</div>}
                </div>
              )}
              <div className="mt-4 flex gap-2">
                <Button size="sm" className="flex-1" style={{ background: g.color }} onClick={() => setAlloc({ goalId: g.id, amount: String(Math.max(0, Math.round(netPrevMonth > 0 ? Math.min(netPrevMonth, left) : 500))) })}><HandCoins size={15} />הפקדה</Button>
                <Button size="sm" variant="ghost" onClick={() => setEdit({ ...g })}><Pencil size={15} /></Button>
                <Button size="sm" variant="ghost" onClick={async () => (await ask(`למחוק את המטרה "${g.name}"?`, 'מחיקה')) && update((s) => ({ ...s, goals: s.goals.filter((x) => x.id !== g.id) }))}><Trash2 size={15} /></Button>
              </div>
            </Card>
          )
        })}
      </div>
      {alloc && (
        <Modal open onClose={() => setAlloc(null)} title="הקצאת כסף למטרה" footer={<div className="flex gap-2"><Button className="flex-1" variant="success" onClick={() => doAlloc(alloc.goalId, Number(alloc.amount) || 0)}>הפקדה</Button><Button variant="danger" onClick={() => doAlloc(alloc.goalId, -(Number(alloc.amount) || 0))}>משיכה</Button></div>}>
          <div className="space-y-3">
            <Field label="מטרה"><Select value={alloc.goalId} onChange={(e) => setAlloc({ ...alloc, goalId: e.target.value })}>{state.goals.map((g) => <option key={g.id} value={g.id}>{g.emoji} {g.name}</option>)}</Select></Field>
            <Field label="סכום (₪)"><Input inputMode="decimal" className="h-14 text-2xl font-black" value={alloc.amount} onChange={(e) => setAlloc({ ...alloc, amount: e.target.value })} /></Field>
            <div className="flex flex-wrap gap-2">
              {netPrevMonth > 0 && <Button size="sm" variant="soft" onClick={() => setAlloc({ ...alloc, amount: String(Math.round(netPrevMonth)) })}>כל רווח החודש הקודם (<Money value={netPrevMonth} />)</Button>}
              {netPrevMonth > 0 && <Button size="sm" variant="soft" onClick={() => setAlloc({ ...alloc, amount: String(Math.round(netPrevMonth / 2)) })}>חצי מהרווח</Button>}
              {netThisMonth > 0 && ui.month !== addMonths(currentMonth(), -1) && <Button size="sm" variant="soft" onClick={() => setAlloc({ ...alloc, amount: String(Math.round(netThisMonth)) })}>רווח {monthLabel(ui.month)}</Button>}
            </div>
          </div>
        </Modal>
      )}
      {edit && (
        <Modal open onClose={() => setEdit(null)} title="מטרת חיסכון" footer={<Button className="w-full" onClick={() => { if (!edit.name || !Number(edit.target)) return toast('נא למלא שם וסכום יעד', 'err'); saveGoal({ ...edit, target: Number(edit.target), saved: Number(edit.saved) || 0 }) }}>שמירה</Button>}>
          <div className="grid grid-cols-4 gap-3">
            <Field label="אימוג׳י"><Input className="text-center text-xl" value={edit.emoji} onChange={(e) => setEdit({ ...edit, emoji: e.target.value })} /></Field>
            <Field label="שם המטרה" className="col-span-3"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="חופשה, ריהוט, קרן חירום…" /></Field>
            <Field label="סכום יעד" className="col-span-2"><Input inputMode="decimal" value={edit.target} onChange={(e) => setEdit({ ...edit, target: e.target.value })} /></Field>
            <Field label="נחסך עד כה" className="col-span-2"><Input inputMode="decimal" value={edit.saved} onChange={(e) => setEdit({ ...edit, saved: e.target.value })} /></Field>
            <Field label="תאריך יעד (לא חובה)" className="col-span-2" hint={edit.deadline && Number(edit.target) > 0 && monthDiff(currentMonth(), edit.deadline.slice(0, 7)) > 0 ? `≈ ${fmt((Number(edit.target) - (Number(edit.saved) || 0)) / monthDiff(currentMonth(), edit.deadline.slice(0, 7)))} בחודש כדי להגיע בזמן` : null}><Input type="date" value={edit.deadline} onChange={(e) => setEdit({ ...edit, deadline: e.target.value })} /></Field>
            <div className="col-span-2">
              <span className="mb-1.5 block text-xs font-semibold text-slate-500">צבע</span>
              <div className="flex flex-wrap gap-1.5">{COLOR_CHOICES.slice(0, 12).map((c) => <button key={c} onClick={() => setEdit({ ...edit, color: c })} className={cx('h-6 w-6 rounded-full cursor-pointer', edit.color === c && 'ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900')} style={{ background: c }} />)}</div>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

/* ---------------- סימולטור ---------------- */
function Simulator() {
  const { state } = useStore()
  const cats = useCategories()
  const items = useMemo(() => effectiveItems(state.transactions, { spread: state.settings.spreadBimonthly, includeOneTime: false }), [state.transactions, state.settings.spreadBimonthly])
  const base = useMemo(() => {
    const ms = [1, 2, 3].map((i) => addMonths(currentMonth(), -i))
    const ss = ms.map((m) => summarize(items, [m]))
    const byCat = {}
    cats.expense.forEach((c) => { byCat[c.id] = average(ss.map((s) => s.byCat[c.id] || 0)) })
    return { income: average(ss.map((s) => s.income)), expense: average(ss.map((s) => s.expense)), byCat }
  }, [items, cats])
  const varCats = cats.expense.filter((c) => base.byCat[c.id] > 0).sort((a, b) => base.byCat[b.id] - base.byCat[a.id])
  const [cutCat, setCutCat] = useState(varCats.find((c) => c.id === 'fun') ? 'fun' : varCats[0]?.id || 'fun')
  const [cut, setCut] = useState(400)
  const [cutCat2, setCutCat2] = useState(varCats.find((c) => c.id === 'eatout') ? 'eatout' : varCats[1]?.id || 'eatout')
  const [cut2, setCut2] = useState(0)
  const [extra, setExtra] = useState(800)
  const goalsOpen = state.goals.filter((g) => g.saved < g.target)
  const [goalId, setGoalId] = useState(goalsOpen[0]?.id || 'custom')
  const [custom, setCustom] = useState(20000)
  const [share, setShare] = useState(100)

  const goal = state.goals.find((g) => g.id === goalId)
  const remaining = goal ? Math.max(0, goal.target - goal.saved) : custom
  const baseNet = base.income - base.expense
  const simNet = baseNet + extra + cut + cut2
  const toGoal = (net) => (net * share / 100 > 0 ? Math.ceil(remaining / (net * share / 100)) : Infinity)
  const mBase = toGoal(baseNet); const mSim = toGoal(simNet)
  const monthsLeftInYear = 12 - new Date().getMonth()
  const thisYear = new Date().getFullYear()
  const endYearBase = baseNet * monthsLeftInYear; const endYearSim = simNet * monthsLeftInYear
  const horizon = Math.min(36, Math.max(12, Number.isFinite(mSim) ? mSim + 3 : 24, Number.isFinite(mBase) ? Math.min(mBase + 2, 36) : 0))
  const chart = Array.from({ length: horizon + 1 }, (_, i) => ({ label: i === 0 ? 'היום' : monthShort(addMonths(currentMonth(), i)), base: Math.round(baseNet * share / 100 * i), sim: Math.round(simNet * share / 100 * i) }))
  const reachLabel = (m) => Number.isFinite(m) ? (m === 0 ? 'כבר הושג!' : `${m} חודשים · ${monthLabel(addMonths(currentMonth(), m))}`) : 'לא יושג בקצב הזה'


  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <Card title='סימולטור "מה אם?"' icon={Calculator} subtitle="לא משנה את נתוני האמת — רק משחקים עם תרחישים" className="lg:col-span-2">
        <div className="mb-4 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl bg-emerald-50 p-2 dark:bg-emerald-500/10"><div className="text-slate-500">הכנסה ממוצעת</div><Money className="font-bold text-emerald-700 dark:text-emerald-300" value={base.income} /></div>
          <div className="rounded-xl bg-rose-50 p-2 dark:bg-rose-500/10"><div className="text-slate-500">הוצאה ממוצעת</div><Money className="font-bold text-rose-600 dark:text-rose-300" value={base.expense} /></div>
          <div className="rounded-xl bg-indigo-50 p-2 dark:bg-indigo-500/10"><div className="text-slate-500">נטו בחודש</div><Money className="font-bold text-indigo-700 dark:text-indigo-300" value={baseNet} signed /></div>
        </div>
        <p className="mb-3 text-[11px] text-slate-400">* ממוצע 3 החודשים האחרונים, שוטף בלבד</p>
        <div className="space-y-3">
          <Slider label="קיצוץ בהוצאה" value={cut} onChange={setCut} max={Math.max(500, Math.round((base.byCat[cutCat] || 0) / 50) * 50)} color="#FB7185">
            <Select className="mb-2 h-9" value={cutCat} onChange={(e) => { setCutCat(e.target.value); setCut(0) }}>{varCats.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name} (ממוצע {fmt(base.byCat[c.id])})</option>)}</Select>
          </Slider>
          <Slider label="קיצוץ נוסף" value={cut2} onChange={setCut2} max={Math.max(500, Math.round((base.byCat[cutCat2] || 0) / 50) * 50)} color="#F59E0B">
            <Select className="mb-2 h-9" value={cutCat2} onChange={(e) => { setCutCat2(e.target.value); setCut2(0) }}>{varCats.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name} (ממוצע {fmt(base.byCat[c.id])})</option>)}</Select>
          </Slider>
          <Slider label="תוספת להכנסה החודשית" value={extra} onChange={setExtra} max={10000} color="#10B981" />
          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
            <Field label="היעד שלנו">
              <Select value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                {state.goals.map((g) => <option key={g.id} value={g.id}>{g.emoji} {g.name} (נותרו {fmt(Math.max(0, g.target - g.saved))})</option>)}
                <option value="custom">✏️ סכום חופשי</option>
              </Select>
            </Field>
            {goalId === 'custom' && <Input className="mt-2" inputMode="numeric" value={custom} onChange={(e) => setCustom(Number(e.target.value.replace(/\D/g, '')) || 0)} />}
            <div className="mt-3 flex items-center justify-between text-sm"><span className="text-slate-600 dark:text-slate-300">אחוז מהרווח שמופנה ליעד</span><span className="num font-black text-indigo-600">{share}%</span></div>
            <input type="range" min="10" max="100" step="5" value={share} onChange={(e) => setShare(Number(e.target.value))} className="w-full" />
          </div>
        </div>
      </Card>
      <div className="space-y-5 lg:col-span-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <ResultTile title="נטו חודשי בתרחיש" value={<Money value={simNet} signed />} sub={<>היום: <Money value={baseNet} signed /> · שיפור של <Money value={simNet - baseNet} /></>} color="#6366F1" />
          <ResultTile title="מתי נגיע ליעד?" value={<span className="text-xl">{reachLabel(mSim)}</span>} sub={Number.isFinite(mBase) && Number.isFinite(mSim) && mBase > mSim ? <span className="font-semibold text-emerald-600">🚀 {mBase - mSim} חודשים מהר יותר מהקצב הנוכחי</span> : <>בקצב הנוכחי: {reachLabel(mBase)}</>} color="#10B981" />
          <ResultTile title={`עד סוף ${thisYear} (${monthsLeftInYear === 1 ? 'נותר חודש אחד' : `נותרו ${monthsLeftInYear} ח׳`})`} value={<Money value={endYearSim} signed />} sub={<>לעומת <Money value={endYearBase} signed /> בקצב הנוכחי</>} color="#F59E0B" />
          <ResultTile title={`כל שנת ${thisYear + 1} (ינו׳–דצמ׳)`} value={<Money value={simNet * 12} signed />} sub={<>לעומת <Money value={baseNet * 12} signed /> בקצב הנוכחי · תוספת <Money value={(simNet - baseNet) * 12} /></>} color="#EC4899" />
        </div>
        <Card title="תחזית צבירה ליעד" icon={Sparkles}>
          <div className="h-72">
            <ResponsiveContainer>
              <AreaChart data={chart} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="simA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366F1" stopOpacity={0.45} /><stop offset="100%" stopColor="#6366F1" stopOpacity={0.02} /></linearGradient>
                  <linearGradient id="simB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#94A3B8" stopOpacity={0.3} /><stop offset="100%" stopColor="#94A3B8" stopOpacity={0.02} /></linearGradient>
                </defs>
                <CartesianGrid stroke="#94A3B8" strokeOpacity={0.18} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} reversed interval="preserveStartEnd" />
                <YAxis orientation="right" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={56} />
                <Tooltip content={<ChartTooltip />} />
                <Legend formatter={(v) => <span className="text-sm text-slate-600 dark:text-slate-300">{v}</span>} />
                <ReferenceLine y={remaining} stroke="#10B981" strokeDasharray="6 4" strokeWidth={2} label={{ value: `🎯 ${fmtShort(remaining)}`, position: 'insideTopLeft', fill: '#10B981', fontSize: 12 }} />
                <Area type="monotone" dataKey="base" name="בקצב הנוכחי" stroke="#94A3B8" strokeWidth={2} strokeDasharray="5 4" fill="url(#simB)" />
                <Area type="monotone" dataKey="sim" name="בתרחיש" stroke="#6366F1" strokeWidth={3} fill="url(#simA)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  )
}

function ResultTile({ title, value, sub, color }) {
  return (
    <div className="fade-up relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
      <div className="absolute inset-y-0 right-0 w-1.5" style={{ background: color }} />
      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{title}</div>
      <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{value}</div>
      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</div>
    </div>
  )
}

function Slider({ label, value, onChange, max, color, children }) {
return (
  <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
    <div className="mb-2 flex items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</span><span className="num text-lg font-black" style={{ color }}>+{fmt(value)}</span></div>
    {children}
    <input type="range" min="0" max={max} step="50" value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full" style={{ accentColor: color }} />
  </div>
)
}
