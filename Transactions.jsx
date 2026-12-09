import { useMemo, useState } from 'react'
import { Search, Plus, Download, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useStore, useCategories } from '../lib/store'
import { periodMonths } from '../lib/useData'
import { Card, MonthPicker, Segmented, Input, Select, Button, Money } from '../components/ui'
import TxTable from '../components/TxTable'
import AnomalyPanel from '../components/AnomalyPanel'
import { METHODS, monthKey } from '../lib/format'

export default function Transactions() {
  const { state, ui, openQuickAdd, ask, deleteTransactions, toast } = useStore()
  const cats = useCategories()
  const [q, setQ] = useState('')
  const [scope, setScope] = useState('period')
  const [type, setType] = useState('all')
  const [cat, setCat] = useState('')
  const [kind, setKind] = useState('all')
  const [method, setMethod] = useState('')
  const [partner, setPartner] = useState('')

  const months = useMemo(() => new Set(periodMonths(ui)), [ui.month, ui.view])
  const list = useMemo(() => {
    const qq = q.trim().toLowerCase()
    return state.transactions.filter((t) => {
      if (scope === 'period' && !months.has(monthKey(t.date))) return false
      if (type !== 'all' && t.type !== type) return false
      if (cat && t.categoryId !== cat && !t.splits?.some((s) => s.categoryId === cat)) return false
      if (kind === 'cur' && t.oneTime) return false
      if (kind === 'one' && !t.oneTime) return false
      if (method && t.method !== method) return false
      if (partner && (t.partnerId || 'shared') !== partner) return false
      if (qq && !(`${t.description} ${cats.get(t.categoryId).name} ${t.amount}`.toLowerCase().includes(qq))) return false
      return true
    }).sort((a, b) => b.date.localeCompare(a.date))
  }, [state.transactions, q, scope, type, cat, kind, method, partner, months, cats])

  const inc = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const exp = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  const exportCsv = () => {
    const rows = [['תאריך', 'תיאור', 'סוג', 'קטגוריה', 'סכום', 'אמצעי תשלום', 'חד-פעמי', 'תשלומים']]
    list.forEach((t) => rows.push([t.date, t.description, t.type === 'income' ? 'הכנסה' : 'הוצאה', cats.get(t.categoryId).name, t.amount, METHODS[t.method]?.label || '', t.oneTime ? 'כן' : '', t.installment ? `${t.installment.n}/${t.installment.total}` : '']))
    const csv = '﻿' + rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'עסקאות.csv'; a.click()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented size="sm" value={scope} onChange={setScope} options={[{ value: 'period', label: 'לפי תקופה' }, { value: 'all', label: 'כל הזמנים' }]} />
          {scope === 'period' && <MonthPicker />}
        </div>
        <div className="flex gap-2">
          <Button variant="danger" size="sm" disabled={!list.length} onClick={async () => { if (await ask(`למחוק ${list.length} עסקאות שמוצגות עכשיו (לפי הסינון)? אי אפשר לבטל.`, 'מחיקה')) { deleteTransactions(list.map((t) => t.id)); toast(`נמחקו ${list.length} עסקאות`) } }}><Trash2 size={15} />מחיקת המוצגות ({list.length})</Button>
          <Button variant="outline" size="sm" onClick={exportCsv}><Download size={15} />ייצוא CSV</Button>
          <Button size="sm" onClick={() => openQuickAdd()}><Plus size={15} />עסקה חדשה</Button>
        </div>
      </div>

      <AnomalyPanel />
      <Card>
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input className="h-12 pr-10 text-base" placeholder="חיפוש חופשי: בית עסק, קטגוריה או סכום…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal size={16} className="text-slate-400" />
            <Segmented size="sm" value={type} onChange={setType} options={[{ value: 'all', label: 'הכל' }, { value: 'expense', label: 'הוצאות' }, { value: 'income', label: 'הכנסות' }]} />
            <Segmented size="sm" value={kind} onChange={setKind} options={[{ value: 'all', label: 'הכל' }, { value: 'cur', label: '🔁 שוטף' }, { value: 'one', label: '📦 חד-פעמי' }]} />
            <Select className="h-8 w-auto! text-xs" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">כל הקטגוריות</option>
              {cats.list.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
            </Select>
            <Select className="h-8 w-auto! text-xs" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="">כל אמצעי התשלום</option>
              {Object.entries(METHODS).map(([k, m]) => <option key={k} value={k}>{m.emoji} {m.label}</option>)}
            </Select>
            <Select className="h-8 w-auto! text-xs" value={partner} onChange={(e) => setPartner(e.target.value)}>
              <option value="">כל השיוכים</option>
              <option value="shared">🏡 משותף</option>
              {state.settings.partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </div>
          <div className="flex flex-wrap gap-4 rounded-xl bg-slate-50 px-4 py-2.5 text-sm dark:bg-slate-800/50">
            <span className="text-slate-500">{list.length} עסקאות</span>
            <span className="text-slate-500">הכנסות: <Money value={inc} className="font-bold text-emerald-600 dark:text-emerald-400" /></span>
            <span className="text-slate-500">הוצאות: <Money value={exp} className="font-bold text-rose-500" /></span>
            <span className="text-slate-500">נטו: <Money value={inc - exp} signed className="font-bold text-slate-800 dark:text-white" /></span>
          </div>
        </div>
        <div className="mt-3"><TxTable transactions={list} /></div>
      </Card>
    </div>
  )
}
