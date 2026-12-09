import { useState } from 'react'
import { Pencil, Trash2, Split, Check, X, Plus, Repeat, FileUp, Package } from 'lucide-react'
import { useStore, useCategories } from '../lib/store'
import { Money, Badge, CatIcon, Modal, Button, Input, Select, cx, Empty } from './ui'
import { METHODS, fmtDate, fmt } from '../lib/format'

export default function TxTable({ transactions, compact, maxHeight, limit = 400 }) {
  const { updateTransaction, deleteTransaction, toast, state, ask } = useStore()
  const cats = useCategories()
  const [editId, setEditId] = useState(null)
  const [draft, setDraft] = useState(null)
  const [splitTx, setSplitTx] = useState(null)
  const [shown, setShown] = useState(limit)
  const partners = Object.fromEntries(state.settings.partners.map((p) => [p.id, p]))

  if (!transactions.length) return <Empty emoji="🔍" title="אין עסקאות להצגה" text="נסו לשנות את הסינון או להוסיף עסקה חדשה." />

  const startEdit = (t) => { setEditId(t.id); setDraft({ ...t, amount: String(t.amount) }) }
  const saveEdit = () => {
    const amount = Number(draft.amount)
    if (!amount) return toast('סכום לא תקין', 'err')
    updateTransaction(editId, { date: draft.date, description: draft.description, amount, categoryId: draft.categoryId, method: draft.method, oneTime: draft.oneTime, partnerId: draft.partnerId, splits: draft.splits?.length && Math.abs(draft.splits.reduce((s, p) => s + p.amount, 0) - amount) > 0.01 ? undefined : draft.splits })
    setEditId(null); toast('נשמר ✓')
  }

  return (
    <>
      <div className={cx('scroll-thin divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800', maxHeight && 'pe-1')} style={maxHeight ? { maxHeight } : {}}>
        {transactions.slice(0, shown).map((t) => {
          const c = cats.get(t.categoryId)
          if (editId === t.id) {
            const list = t.type === 'income' ? cats.income : cats.expense
            return (
              <div key={t.id} className="pop grid grid-cols-2 gap-2 rounded-2xl bg-indigo-50/60 p-3 sm:grid-cols-6 dark:bg-indigo-500/10">
                <Input className="col-span-2" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
                <Input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
                <Input inputMode="decimal" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
                <Select className="col-span-2 sm:col-span-1" value={draft.categoryId} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value, splits: undefined })}>
                  {list.map((x) => <option key={x.id} value={x.id}>{x.emoji} {x.name}</option>)}
                </Select>
                <Select value={draft.method} onChange={(e) => setDraft({ ...draft, method: e.target.value })}>
                  {Object.entries(METHODS).map(([k, m]) => <option key={k} value={k}>{m.emoji} {m.label}</option>)}
                </Select>
                <Select value={draft.partnerId || ''} onChange={(e) => setDraft({ ...draft, partnerId: e.target.value })}>
                  <option value="">🏡 משותף</option>
                  {state.settings.partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={!!draft.oneTime} onChange={(e) => setDraft({ ...draft, oneTime: e.target.checked })} />חד-פעמי
                </label>
                <div className="col-span-2 flex gap-2 sm:col-span-3 sm:justify-end">
                  <Button size="sm" onClick={saveEdit}><Check size={15} />שמירה</Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditId(null)}><X size={15} />ביטול</Button>
                </div>
              </div>
            )
          }
          return (
            <div key={t.id} className="group flex items-center gap-3 rounded-xl px-1.5 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/40">
              {t.splits?.length ? (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs" style={{ background: `conic-gradient(${t.splits.map((s, i, arr) => { const st = arr.slice(0, i).reduce((a, b) => a + b.amount, 0) / t.amount * 100; const en = st + (s.amount / t.amount) * 100; return `${cats.get(s.categoryId).color} ${st}% ${en}%` }).join(',')})` }}><Split size={15} className="text-white" /></span>
              ) : <CatIcon cat={c} size={36} />}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{t.description || c.name}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="num">{fmtDate(t.date)}</span>
                  <span>·</span>
                  <span>{t.splits?.length ? t.splits.map((s) => cats.get(s.categoryId).emoji + ' ' + cats.get(s.categoryId).name).join(' + ') : c.name}</span>
                  {!compact && <span title={METHODS[t.method]?.label}>· {METHODS[t.method]?.emoji} {METHODS[t.method]?.label}</span>}
                  {t.partnerId && partners[t.partnerId] && <Badge color="indigo">{partners[t.partnerId].name}</Badge>}
                  {t.installment && <Badge color="sky">תשלום {t.installment.n}/{t.installment.total}</Badge>}
                  {t.oneTime && <Badge color="amber"><Package size={10} />חד-פעמי</Badge>}
                  {t.bimonthly && <Badge color="violet">דו-חודשי</Badge>}
                  {t.source === 'recurring' && <Repeat size={11} className="text-slate-400" title="הוצאה קבועה" />}
                  {t.source === 'import' && <FileUp size={11} className="text-slate-400" title="יובא מקובץ" />}
                </div>
              </div>
              <Money value={t.type === 'income' ? t.amount : -t.amount} signed decimals className={cx('text-sm font-bold', t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-100')} />
              <div className="flex shrink-0 gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                <IconB onClick={() => startEdit(t)} label="עריכה"><Pencil size={15} /></IconB>
                {t.type === 'expense' && <IconB onClick={() => setSplitTx(t)} label="פיצול בין קטגוריות"><Split size={15} /></IconB>}
                <IconB onClick={async () => { if (await ask(`למחוק את העסקה "${t.description}"?`, 'מחיקה')) { deleteTransaction(t.id); toast('העסקה נמחקה') } }} label="מחיקה" danger><Trash2 size={15} /></IconB>
              </div>
            </div>
          )
        })}
      </div>
      {transactions.length > shown && <div className="pt-3 text-center"><Button variant="soft" size="sm" onClick={() => setShown((s) => s + 400)}>הצגת עוד {Math.min(400, transactions.length - shown)}</Button></div>}
      {splitTx && <SplitModal tx={splitTx} onClose={() => setSplitTx(null)} />}
    </>
  )
}

function IconB({ children, onClick, label, danger }) {
  return <button onClick={onClick} title={label} aria-label={label} className={cx('rounded-lg p-1.5 transition cursor-pointer', danger ? 'text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10' : 'text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10')}>{children}</button>
}

export function SplitModal({ tx, onClose }) {
  const { updateTransaction, toast } = useStore()
  const cats = useCategories()
  const [parts, setParts] = useState(() => tx.splits?.length ? tx.splits.map((p) => ({ ...p, amount: String(p.amount) })) : [{ categoryId: tx.categoryId, amount: String(tx.amount) }, { categoryId: 'pharm', amount: '0' }])
  const sum = parts.reduce((s, p) => s + (Number(p.amount) || 0), 0)
  const rest = Math.round((tx.amount - sum) * 100) / 100
  const save = () => {
    if (Math.abs(rest) > 0.01) return toast('סכום החלקים חייב להיות שווה לסכום העסקה', 'err')
    const clean = parts.filter((p) => Number(p.amount) > 0).map((p) => ({ categoryId: p.categoryId, amount: Number(p.amount) }))
    updateTransaction(tx.id, clean.length > 1 ? { splits: clean, categoryId: clean.sort((a, b) => b.amount - a.amount)[0].categoryId } : { splits: undefined, categoryId: clean[0]?.categoryId || tx.categoryId })
    toast('העסקה פוצלה ✂️'); onClose()
  }
  return (
    <Modal open onClose={onClose} title="פיצול עסקה בין קטגוריות"
      footer={<div className="flex gap-2"><Button onClick={save} className="flex-1">שמירת פיצול</Button>{tx.splits?.length > 0 && <Button variant="danger" onClick={() => { updateTransaction(tx.id, { splits: undefined }); onClose() }}>ביטול פיצול</Button>}</div>}>
      <div className="mb-4 rounded-2xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
        <div className="font-bold text-slate-800 dark:text-white">{tx.description}</div>
        <div className="text-slate-500">סכום העסקה: <Money value={tx.amount} decimals className="font-bold" /></div>
      </div>
      <div className="space-y-2">
        {parts.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <Select value={p.categoryId} onChange={(e) => setParts(parts.map((x, j) => j === i ? { ...x, categoryId: e.target.value } : x))}>
              {cats.expense.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
            </Select>
            <Input className="w-32" inputMode="decimal" value={p.amount} onChange={(e) => setParts(parts.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} />
            <button onClick={() => setParts(parts.filter((_, j) => j !== i))} className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer" disabled={parts.length <= 1}><Trash2 size={16} /></button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <Button variant="soft" size="sm" onClick={() => setParts([...parts, { categoryId: 'home', amount: rest > 0 ? String(rest) : '0' }])}><Plus size={15} />חלק נוסף</Button>
        <span className={cx('text-sm font-semibold', Math.abs(rest) < 0.01 ? 'text-emerald-600' : 'text-rose-500')}>{Math.abs(rest) < 0.01 ? '✓ מאוזן' : `נותר לשייך: ${fmt(rest, true)}`}</span>
      </div>
    </Modal>
  )
}
