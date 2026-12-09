import { useMemo, useState } from 'react'
import { ArrowDownCircle, ArrowUpCircle, Sparkles } from 'lucide-react'
import { Modal, Button, Field, Input, Select, Toggle, cx, Segmented } from './ui'
import { useStore, useCategories } from '../lib/store'
import { categorize } from '../lib/calc'
import { METHODS, todayISO, uid, addMonths, pad, daysInMonth, fmt } from '../lib/format'
import { ONE_TIME_CATEGORIES } from '../lib/categories'

export default function QuickAdd() {
  const { state, ui, closeQuickAdd, addTransactions, updateTransaction, toast } = useStore()
  const cats = useCategories()
  const editing = ui.quickAdd?.edit
  const [f, setF] = useState(() => editing ? { ...editing, amount: String(editing.amount), installments: false, nPayments: 1 } : {
    type: ui.quickAdd?.type || 'expense', amount: '', description: '', categoryId: ui.quickAdd?.type === 'income' ? 'salary' : 'groceries',
    date: todayISO(), method: 'credit', oneTime: false, partnerId: '', installments: false, nPayments: 3, catTouched: false,
  })
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const list = f.type === 'income' ? cats.income : cats.expense
  const suggested = useMemo(() => categorize(f.description, state.rules), [f.description, state.rules])

  const onDesc = (v) => {
    const s = categorize(v, state.rules)
    const patch = { description: v }
    if (s && !f.catTouched && cats.byId[s]?.type === f.type) { patch.categoryId = s; if (ONE_TIME_CATEGORIES.includes(s)) patch.oneTime = true }
    set(patch)
  }

  const save = (e) => {
    e?.preventDefault()
    const amount = Number(String(f.amount).replace(/[^\d.-]/g, ''))
    if (!amount || amount <= 0) return toast('נא להזין סכום', 'err')
    const base = { type: f.type, categoryId: f.categoryId, description: f.description || cats.get(f.categoryId).name, method: f.method, oneTime: !!f.oneTime, partnerId: f.partnerId || '' }
    if (editing) {
      updateTransaction(editing.id, { ...base, amount, date: f.date })
      toast('העסקה עודכנה')
    } else if (f.installments && f.type === 'expense' && Number(f.nPayments) > 1) {
      const n = Number(f.nPayments)
      const per = Math.round((amount / n) * 100) / 100
      const day = Number(f.date.slice(8, 10))
      const groupId = uid()
      const txs = Array.from({ length: n }, (_, i) => {
        const m = addMonths(f.date.slice(0, 7), i)
        return { ...base, id: uid(), amount: per, date: `${m}-${pad(Math.min(day, daysInMonth(m)))}`, source: 'manual', installment: { n: i + 1, total: n, totalAmount: amount, groupId } }
      })
      addTransactions(txs)
      toast(`נוספו ${n} תשלומים של ${fmt(per)} 🎯`)
    } else {
      addTransactions([{ ...base, id: uid(), amount, date: f.date, source: 'manual' }])
      toast(f.type === 'income' ? 'הכנסה נוספה 💰' : 'הוצאה נוספה ✓')
    }
    closeQuickAdd()
  }

  return (
    <Modal open onClose={closeQuickAdd} title={editing ? 'עריכת עסקה' : 'הוספה מהירה'}
      footer={<div className="flex gap-2"><Button className="flex-1" size="lg" variant={f.type === 'income' ? 'success' : 'primary'} onClick={save}>{editing ? 'שמירת שינויים' : f.type === 'income' ? 'הוספת הכנסה' : 'הוספת הוצאה'}</Button><Button variant="ghost" size="lg" onClick={closeQuickAdd}>ביטול</Button></div>}>
      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {[['expense', 'הוצאה', ArrowDownCircle, 'from-rose-400 to-orange-400'], ['income', 'הכנסה', ArrowUpCircle, 'from-emerald-400 to-teal-500']].map(([v, l, I, g]) => (
            <button type="button" key={v} onClick={() => set({ type: v, categoryId: v === 'income' ? 'salary' : 'groceries', catTouched: false })}
              className={cx('flex items-center justify-center gap-2 rounded-2xl py-3 font-bold transition cursor-pointer', f.type === v ? `bg-gradient-to-l ${g} text-white shadow-lg` : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400')}>
              <I size={20} />{l}
            </button>
          ))}
        </div>
        <div className="relative">
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-3xl font-bold text-slate-300">₪</span>
          <input autoFocus inputMode="decimal" placeholder="0" value={f.amount} onChange={(e) => set({ amount: e.target.value })}
            className="num h-20 w-full rounded-2xl border-2 border-slate-200 bg-slate-50 pr-12 pl-4 text-4xl font-black text-slate-900 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
        </div>
        <Field label="תיאור" hint={suggested && !f.catTouched ? `סווג אוטומטית לפי כלל: ${cats.get(suggested).emoji} ${cats.get(suggested).name}` : null}>
          <Input value={f.description} onChange={(e) => onDesc(e.target.value)} placeholder={f.type === 'income' ? 'למשל: משכורת נובמבר' : 'למשל: שופרסל דיל'} />
        </Field>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">קטגוריה</span>
          <div className="scroll-thin grid max-h-44 grid-cols-3 gap-1.5 overflow-y-auto sm:grid-cols-4">
            {list.map((c) => (
              <button type="button" key={c.id} onClick={() => set({ categoryId: c.id, catTouched: true, oneTime: ONE_TIME_CATEGORIES.includes(c.id) ? true : f.oneTime })}
                className={cx('flex flex-col items-center gap-0.5 rounded-xl border p-2 text-[11px] font-semibold transition cursor-pointer', f.categoryId === c.id ? 'border-transparent text-white shadow-md' : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300')}
                style={f.categoryId === c.id ? { background: c.color } : {}}>
                <span className="text-lg">{c.emoji}</span><span className="truncate w-full text-center">{c.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="תאריך"><Input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
          <Field label="אמצעי תשלום">
            <Select value={f.method} onChange={(e) => set({ method: e.target.value })}>
              {Object.entries(METHODS).map(([k, m]) => <option key={k} value={k}>{m.emoji} {m.label}</option>)}
            </Select>
          </Field>
          <Field label="שיוך (לא חובה)">
            <Select value={f.partnerId} onChange={(e) => set({ partnerId: e.target.value })}>
              <option value="">🏡 משותף</option>
              {state.settings.partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
        </div>
        {f.type === 'expense' && (
          <div className="space-y-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <Toggle checked={f.oneTime} onChange={(v) => set({ oneTime: v })} label="הוצאה חד-פעמית / מעבר דירה" />
            {!editing && <>
              <Toggle checked={f.installments} onChange={(v) => set({ installments: v })} label="עסקה בתשלומים" />
              {f.installments && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-slate-500">מספר תשלומים</span>
                  <Input type="number" min="2" max="60" className="w-20" value={f.nPayments} onChange={(e) => set({ nPayments: e.target.value })} />
                  {Number(f.amount) > 0 && Number(f.nPayments) > 1 && <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-300"><Sparkles size={14} /> {fmt(Number(f.amount) / Number(f.nPayments))} לחודש</span>}
                </div>
              )}
            </>}
          </div>
        )}
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}
