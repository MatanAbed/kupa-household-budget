import { useState } from 'react'
import { House, CalendarClock, Gauge, Phone, Mail, ReceiptText, Plus, Trash2, BellRing, NotebookPen, Wand2, User, Landmark } from 'lucide-react'
import { useStore } from '../lib/store'
import { Card, Field, Input, Button, Money, Progress, Badge, Modal, cx } from '../components/ui'
import { daysUntil, fmtDate, uid, addMonths, pad, todayISO } from '../lib/format'

function Countdown({ label, date, warnDays = 60, emoji }) {
  const d = daysUntil(date)
  const state = d == null ? 'none' : d < 0 ? 'past' : d <= warnDays ? 'warn' : 'ok'
  const cls = { none: 'from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-900', past: 'from-slate-200 to-slate-100 dark:from-slate-800 dark:to-slate-800', warn: 'from-amber-400 to-orange-500 text-white', ok: 'from-indigo-500 to-violet-500 text-white' }[state]
  return (
    <div className={cx('fade-up rounded-3xl bg-gradient-to-br p-5 shadow-sm', cls)}>
      <div className="flex items-center justify-between text-sm font-semibold opacity-90"><span>{emoji} {label}</span>{state === 'warn' && <BellRing size={18} className="animate-bounce" />}</div>
      <div className="num mt-2 text-4xl font-black">{d == null ? '—' : d < 0 ? 'עבר' : d}</div>
      <div className="text-sm opacity-90">{d == null ? 'לא הוגדר תאריך' : d < 0 ? `לפני ${-d} ימים · ${fmtDate(date)}` : `ימים · ${fmtDate(date)}`}</div>
      {state === 'warn' && <div className="mt-2 rounded-xl bg-white/20 px-3 py-1.5 text-xs font-bold">⏰ המועד מתקרב — זה הזמן להחליט!</div>}
    </div>
  )
}

export default function Apartment() {
  const { state, update, toast } = useStore()
  const a = state.apartment
  const set = (patch) => update((s) => ({ ...s, apartment: { ...s.apartment, ...patch } }))
  const [gen, setGen] = useState(null)
  const checks = [...(a.checks || [])].sort((x, y) => x.date.localeCompare(y.date))
  const cleared = checks.filter((c) => c.cleared)
  const totalDays = a.contractStart && a.contractEnd ? (new Date(a.contractEnd) - new Date(a.contractStart)) / 86400000 : 0
  const passed = a.contractStart ? Math.max(0, (new Date() - new Date(a.contractStart)) / 86400000) : 0

  const generate = () => {
    const n = Number(gen.count) || 12
    const list = Array.from({ length: n }, (_, i) => {
      const m = addMonths(gen.start.slice(0, 7), i)
      return { id: uid(), number: gen.first ? String(Number(gen.first) + i) : '', date: `${m}-${gen.start.slice(8, 10)}`, amount: Number(gen.amount) || 0, cleared: false }
    })
    set({ checks: [...(a.checks || []), ...list] }); setGen(null); toast(`נוספו ${n} צ׳קים 🧾`)
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Countdown emoji="🔔" label="הודעה על מימוש אופציה" date={a.optionNoticeDate} warnDays={75} />
        <Countdown emoji="📅" label="סיום החוזה" date={a.contractEnd} warnDays={90} />
        <div className="fade-up rounded-3xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-sm font-semibold text-slate-500">התקדמות החוזה</div>
          <div className="num mt-2 text-4xl font-black text-slate-900 dark:text-white">{totalDays ? Math.min(100, Math.round((passed / totalDays) * 100)) : 0}%</div>
          <Progress className="mt-3" value={passed} max={totalDays || 1} color="#14B8A6" height={10} />
          <div className="mt-2 text-xs text-slate-500">שכ״ד חודשי: <Money value={a.rent} className="font-bold" /></div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="פרטי החוזה" icon={House}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="כתובת" className="col-span-2"><Input value={a.address} onChange={(e) => set({ address: e.target.value })} /></Field>
            <Field label="תחילת חוזה"><Input type="date" value={a.contractStart} onChange={(e) => set({ contractStart: e.target.value })} /></Field>
            <Field label="סיום חוזה"><Input type="date" value={a.contractEnd} onChange={(e) => set({ contractEnd: e.target.value })} /></Field>
            <Field label="מועד אחרון להודעה על אופציה"><Input type="date" value={a.optionNoticeDate} onChange={(e) => set({ optionNoticeDate: e.target.value })} /></Field>
            <Field label="אורך האופציה (חודשים)"><Input type="number" value={a.optionMonths} onChange={(e) => set({ optionMonths: Number(e.target.value) })} /></Field>
            <Field label="שכר דירה חודשי (₪)"><Input inputMode="numeric" value={a.rent || ''} onChange={(e) => set({ rent: Number(e.target.value.replace(/\D/g, '')) })} /></Field>
            <Field label="ביטחונות / ערבות"><Input value={a.deposit} onChange={(e) => set({ deposit: e.target.value })} /></Field>
          </div>
        </Card>

        <div className="space-y-5">
          <Card title="בעל הדירה" icon={User}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="שם" className="col-span-2"><Input value={a.landlord.name} onChange={(e) => set({ landlord: { ...a.landlord, name: e.target.value } })} /></Field>
              <Field label="טלפון"><div className="flex gap-1.5"><Input dir="ltr" value={a.landlord.phone} onChange={(e) => set({ landlord: { ...a.landlord, phone: e.target.value } })} />{a.landlord.phone && <a href={`tel:${a.landlord.phone}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15"><Phone size={17} /></a>}</div></Field>
              <Field label="אימייל"><div className="flex gap-1.5"><Input dir="ltr" value={a.landlord.email} onChange={(e) => set({ landlord: { ...a.landlord, email: e.target.value } })} />{a.landlord.email && <a href={`mailto:${a.landlord.email}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15"><Mail size={17} /></a>}</div></Field>
              <Field label="פרטי חשבון להעברה" className="col-span-2"><Input value={a.landlord.bank} onChange={(e) => set({ landlord: { ...a.landlord, bank: e.target.value } })} /></Field>
            </div>
          </Card>
          <Card title="מוני כניסה" icon={Gauge} subtitle="הקריאה ביום הכניסה לדירה — חשוב לשמור לסוף החוזה">
            <div className="grid grid-cols-3 gap-3">
              {[['electricity', '⚡ חשמל', '#F59E0B'], ['water', '💧 מים', '#0EA5E9'], ['gas', '🔥 גז', '#F97316']].map(([k, l, c]) => (
                <div key={k} className="rounded-2xl p-3" style={{ background: c + '14' }}>
                  <div className="mb-1 text-xs font-bold" style={{ color: c }}>{l}</div>
                  <input dir="ltr" value={a.meters[k]} onChange={(e) => set({ meters: { ...a.meters, [k]: e.target.value } })} className="num w-full bg-transparent text-xl font-black text-slate-800 outline-none dark:text-white" placeholder="0000" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Card title="מעקב צ׳קים" icon={ReceiptText} subtitle={`${cleared.length} מתוך ${checks.length} נפרעו`}
        action={<div className="flex gap-2"><Button size="sm" variant="soft" onClick={() => setGen({ count: 12, start: a.contractStart || todayISO(), amount: a.rent || '', first: '' })}><Wand2 size={15} />יצירת סדרת צ׳קים</Button><Button size="sm" variant="outline" onClick={() => set({ checks: [...checks, { id: uid(), number: '', date: todayISO(), amount: a.rent || 0, cleared: false }] })}><Plus size={15} /></Button></div>}>
        <Progress value={cleared.length} max={checks.length || 1} color="#10B981" height={10} className="mb-4" />
        {checks.length ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {checks.map((c, i) => {
              const due = !c.cleared && c.date <= todayISO()
              return (
                <div key={c.id} className={cx('group relative rounded-2xl border p-3 transition', c.cleared ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/10' : due ? 'border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900')}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">צ׳ק {i + 1}{c.number ? ` · #${c.number}` : ''}</span>
                    <button onClick={() => set({ checks: checks.map((x) => x.id === c.id ? { ...x, cleared: !x.cleared } : x) })} className="cursor-pointer">
                      {c.cleared ? <Badge color="green">✓ נפרע</Badge> : due ? <Badge color="amber">אמור להיפרע</Badge> : <Badge color="slate">ממתין</Badge>}
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <input type="date" value={c.date} onChange={(e) => set({ checks: checks.map((x) => x.id === c.id ? { ...x, date: e.target.value } : x) })} className="num w-full bg-transparent text-sm text-slate-700 outline-none dark:text-slate-200" />
                    <input inputMode="numeric" value={c.amount} onChange={(e) => set({ checks: checks.map((x) => x.id === c.id ? { ...x, amount: Number(e.target.value.replace(/\D/g, '')) } : x) })} className="money num w-20 bg-transparent text-left text-sm font-bold text-slate-900 outline-none dark:text-white" />
                  </div>
                  <button onClick={() => set({ checks: checks.filter((x) => x.id !== c.id) })} className="absolute -left-2 -top-2 hidden rounded-full bg-white p-1 text-slate-400 shadow ring-1 ring-slate-200 hover:text-rose-500 group-hover:block dark:bg-slate-800 dark:ring-slate-700"><Trash2 size={12} /></button>
                </div>
              )
            })}
          </div>
        ) : <p className="py-6 text-center text-sm text-slate-500">עוד לא הוזנו צ׳קים. לחצו על "יצירת סדרת צ׳קים" כדי ליצור 12 צ׳קים דחויים בבת אחת.</p>}
      </Card>

      <Card title="הערות" icon={NotebookPen}>
        <textarea rows={4} value={a.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="תיקונים שבעל הדירה אחראי עליהם, מה סוכם, מספרי טלפון של אינסטלטור…" className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
      </Card>

      {gen && (
        <Modal open onClose={() => setGen(null)} title="יצירת סדרת צ׳קים דחויים" footer={<Button className="w-full" onClick={generate}>יצירה</Button>}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="מספר צ׳קים"><Input type="number" value={gen.count} onChange={(e) => setGen({ ...gen, count: e.target.value })} /></Field>
            <Field label="סכום לצ׳ק"><Input inputMode="numeric" value={gen.amount} onChange={(e) => setGen({ ...gen, amount: e.target.value })} /></Field>
            <Field label="תאריך הצ׳ק הראשון"><Input type="date" value={gen.start} onChange={(e) => setGen({ ...gen, start: e.target.value })} /></Field>
            <Field label="מספר צ׳ק ראשון (לא חובה)"><Input value={gen.first} onChange={(e) => setGen({ ...gen, first: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </div>
  )
}
