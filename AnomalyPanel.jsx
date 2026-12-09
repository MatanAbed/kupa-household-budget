import { useMemo } from 'react'
import { ShieldAlert, Trash2, Check, Repeat, Package } from 'lucide-react'
import { useStore, useCategories } from '../lib/store'
import { detectAnomalies } from '../lib/anomalies'
import { Card, Button, cx } from './ui'
import { uid, monthKey, addMonths } from '../lib/format'

export function useAnomalies() {
  const { state } = useStore()
  const cats = useCategories()
  return useMemo(() => detectAnomalies(state, cats), [state.transactions, state.recurring, state.dismissedAlerts, cats]) // eslint-disable-line
}

export default function AnomalyPanel({ limit = 20 }) {
  const { update, deleteTransaction, updateTransaction, toast, ask } = useStore()
  const alerts = useAnomalies()
  const dismiss = (id) => update((s) => ({ ...s, dismissedAlerts: [...(s.dismissedAlerts || []), id] }))
  if (!alerts.length) return (
    <Card><div className="flex items-center gap-3 text-sm text-emerald-700 dark:text-emerald-300"><span className="text-2xl">🛡️</span>בדיקת חריגות: לא נמצאו חיובים כפולים, מנויים נשכחים או הוצאות חריגות. הכל נראה תקין!</div></Card>
  )
  return (
    <Card title="בדיקת חריגות ומנויים" icon={ShieldAlert} subtitle={`${alerts.length} דברים ששווה לבדוק · 6 החודשים האחרונים`}>
      <div className="grid gap-3 md:grid-cols-2">
        {alerts.slice(0, limit).map((a) => (
          <div key={a.id} className={cx('fade-up flex flex-col gap-2 rounded-2xl border p-3.5', a.severity === 'high' ? 'border-rose-200 bg-rose-50/60 dark:border-rose-500/30 dark:bg-rose-500/10' : a.severity === 'medium' ? 'border-amber-200 bg-amber-50/60 dark:border-amber-500/25 dark:bg-amber-500/10' : 'border-sky-200 bg-sky-50/60 dark:border-sky-500/25 dark:bg-sky-500/10')}>
            <div className="flex gap-3">
              <span className="text-2xl">{a.emoji}</span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{a.title}</div>
                <div className="money mt-0.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{a.text}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {a.kind === 'duplicate' && <Button size="sm" variant="danger" onClick={async () => { if (await ask(`למחוק את החיוב הכפול "${a.tx.description}"?`, 'מחיקה')) { deleteTransaction(a.tx.id); toast('הכפילות נמחקה') } }}><Trash2 size={14} />מחיקת הכפילות</Button>}
              {a.kind === 'subscription' && <Button size="sm" variant="soft" onClick={() => {
                update((s) => ({ ...s, recurring: [...s.recurring, { id: uid(), name: a.tx.description, amount: Math.round(a.amount * 100) / 100, categoryId: a.tx.categoryId, frequency: 'monthly', day: Number(a.tx.date.slice(8, 10)), startMonth: addMonths(monthKey(a.tx.date), 1), method: a.tx.method || 'credit', active: true, type: 'expense' }]}))
                dismiss(a.id); toast('נוסף להוצאות הקבועות מהחודש הבא 🔁')
              }}><Repeat size={14} />רישום כמנוי קבוע</Button>}
              {a.kind === 'large' && <Button size="sm" variant="soft" onClick={() => { updateTransaction(a.tx.id, { oneTime: true }); toast('סומן כחד-פעמי 📦') }}><Package size={14} />סימון כחד-פעמי</Button>}
              <Button size="sm" variant="ghost" onClick={() => dismiss(a.id)}><Check size={14} />זה בסדר</Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
