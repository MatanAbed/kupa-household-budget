import { useRef, useState } from 'react'
import { Users, Download, Upload, RotateCcw, Database, Tags, Wand2, Trash2, Plus, Sparkles, Palette, Lock } from 'lucide-react'
import { hashPin, newSalt } from '../lib/pin'
import { useStore, useCategories } from '../lib/store'
import { Card, Field, Input, Select, Button, Toggle, Modal, cx, Badge } from '../components/ui'
import { COLOR_CHOICES } from '../lib/categories'
import { uid, todayISO } from '../lib/format'

export default function Settings() {
  const { state, update, setSettings, toast, resetEmpty, loadSample, importBackup, ask } = useStore()
  const cats = useCategories()
  const fileRef = useRef()
  const [newRule, setNewRule] = useState({ keyword: '', categoryId: 'groceries' })
  const [catEdit, setCatEdit] = useState(null)
  const [showBuiltin, setShowBuiltin] = useState(false)
  const [pinForm, setPinForm] = useState({ current: '', next: '', confirm: '' })
  const savePin = async () => {
    if (s.pinHash && (await hashPin(pinForm.current, s.pinSalt)) !== s.pinHash) return toast('הקוד הנוכחי שגוי', 'err')
    if (!/^\d{4,6}$/.test(pinForm.next)) return toast('קוד של 4–6 ספרות', 'err')
    if (pinForm.next !== pinForm.confirm) return toast('האימות לא תואם', 'err')
    const salt = newSalt()
    setSettings({ pinHash: await hashPin(pinForm.next, salt), pinSalt: salt, pinLength: pinForm.next.length })
    setPinForm({ current: '', next: '', confirm: '' }); toast('קוד הנעילה נשמר 🔒')
  }
  const removePin = async () => {
    if ((await hashPin(pinForm.current, s.pinSalt)) !== s.pinHash) return toast('הקוד הנוכחי שגוי', 'err')
    setSettings({ pinHash: '', pinSalt: '', pinLength: 4 }); setPinForm({ current: '', next: '', confirm: '' }); toast('הנעילה בוטלה')
  }
  const s = state.settings

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `גיבוי-תקציב-${todayISO()}.json`; a.click()
    toast('קובץ הגיבוי ירד 💾')
  }
  const onImport = async (e) => {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    try {
      const obj = JSON.parse(await f.text())
      if (!obj.transactions || !obj.settings) throw new Error('bad')
      if (await ask('הייבוא יחליף את כל הנתונים הנוכחיים. להמשיך?', 'ייבוא')) { importBackup(obj); toast('הגיבוי שוחזר ✓') }
    } catch { toast('קובץ גיבוי לא תקין', 'err') }
  }
  const setPartner = (id, name) => update((st) => ({ ...st, settings: { ...st.settings, partners: st.settings.partners.map((p) => (p.id === id ? { ...p, name } : p)) } }))
  const userRules = state.rules.filter((r) => !r.builtin)
  const builtin = state.rules.filter((r) => r.builtin)

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="משק הבית" icon={Users} subtitle="השמות משמשים לשיוך תלושים וכרטיסים — הכל נכנס לקופה אחת">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="שם הקופה" className="sm:col-span-2"><Input value={s.householdName} onChange={(e) => setSettings({ householdName: e.target.value })} /></Field>
          {s.partners.map((p, i) => <Field key={p.id} label={`בן/בת זוג ${i + 1}`}><Input value={p.name} onChange={(e) => setPartner(p.id, e.target.value)} /></Field>)}
          <Field label="יעד חיסכון (% מההכנסות)"><Input type="number" value={s.savingsTargetPct} onChange={(e) => setSettings({ savingsTargetPct: Number(e.target.value) })} /></Field>
        </div>
        <div className="mt-4 space-y-3">
          <Toggle checked={s.spreadBimonthly} onChange={(v) => setSettings({ spreadBimonthly: v })} label="פריסת חשבונות דו-חודשיים לממוצע חודשי" />
          <Toggle checked={s.dark} onChange={(v) => setSettings({ dark: v })} label="מצב לילה" />
          <Toggle checked={s.privacy} onChange={(v) => setSettings({ privacy: v })} label="מצב פרטיות (טשטוש סכומים)" />
        </div>
      </Card>

      <Card title="גיבוי ונתונים" icon={Database} subtitle="הנתונים נשמרים אוטומטית בדפדפן הזה בלבד (localStorage)">
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="primary" onClick={exportJson}><Download size={16} />ייצוא גיבוי (JSON)</Button>
          <Button variant="outline" onClick={() => fileRef.current.click()}><Upload size={16} />ייבוא גיבוי</Button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={onImport} />
          <Button variant="danger" onClick={async () => { if (await ask('למחוק את כל הנתונים (עסקאות, תקציבים, מטרות, הוצאות קבועות ופרטי הדירה) ולהתחיל נקי? מומלץ לייצא גיבוי קודם.', 'מחיקת הכל')) { resetEmpty(); toast('אופס — מתחילים נקי ✨') } }}><RotateCcw size={16} />איפוס נקי</Button>
          <Button variant="soft" onClick={async () => { if (await ask('לטעון מחדש את נתוני הדוגמה? הנתונים הנוכחיים יוחלפו.', 'טעינה')) { loadSample(); toast('נתוני הדוגמה נטענו') } }}><Sparkles size={16} />טעינת נתוני דוגמה</Button>
        </div>
        <div className="mt-4 rounded-2xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
          📊 {state.transactions.length} עסקאות · {state.recurring.length} הוצאות קבועות · {state.goals.length} מטרות · {userRules.length} כללים אישיים<br />
          💡 מומלץ לייצא גיבוי פעם בחודש ולשמור אותו בתיקייה בטוחה. ניקוי נתוני הדפדפן ימחק את המידע.
        </div>
      </Card>

 <Card title="נעילה בקוד PIN" icon={Lock} subtitle="מסך נעילה בפתיחת האפליקציה — כדי שמי שיושב ליד המחשב לא יראה את הנתונים" className="lg:col-span-2">
        <div className="grid items-end gap-3 sm:grid-cols-4">
          {s.pinHash && <Field label="קוד נוכחי"><Input type="password" inputMode="numeric" maxLength={6} value={pinForm.current} onChange={(e) => setPinForm({ ...pinForm, current: e.target.value.replace(/\D/g, '') })} /></Field>}
          <Field label={s.pinHash ? 'קוד חדש' : 'קוד (4–6 ספרות)'}><Input type="password" inputMode="numeric" maxLength={6} value={pinForm.next} onChange={(e) => setPinForm({ ...pinForm, next: e.target.value.replace(/\D/g, '') })} /></Field>
          <Field label="אימות קוד"><Input type="password" inputMode="numeric" maxLength={6} value={pinForm.confirm} onChange={(e) => setPinForm({ ...pinForm, confirm: e.target.value.replace(/\D/g, '') })} /></Field>
          <div className="flex gap-2"><Button onClick={savePin}><Lock size={15} />{s.pinHash ? 'החלפת קוד' : 'הפעלת נעילה'}</Button>{s.pinHash && <Button variant="danger" onClick={removePin}>ביטול נעילה</Button>}</div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-slate-600 dark:text-slate-300">נעילה אוטומטית אחרי חוסר פעילות:</span>
          <Select className="h-9 w-auto!" value={s.autoLockMin || 0} disabled={!s.pinHash} onChange={(e) => setSettings({ autoLockMin: Number(e.target.value) })}>
            <option value={0}>כבוי</option><option value={2}>2 דקות</option><option value={5}>5 דקות</option><option value={15}>15 דקות</option><option value={30}>30 דקות</option>
          </Select>
          {s.pinHash && <span className="text-xs font-semibold text-emerald-600">🔒 הנעילה פעילה — כפתור מנעול בראש המסך נועל מיד</span>}
        </div>
        <p className="mt-3 text-xs text-slate-400">שימו לב: זו נעילת פרטיות. הנתונים עצמם שמורים בדפדפן בלי הצפנה, וגיבוי JSON לא מוגן בקוד.</p>
      </Card>

      <Card title="כללי סיווג אוטומטיים" icon={Wand2} subtitle="עסקה שהתיאור שלה מכיל את המילה — תסווג אוטומטית" className="lg:col-span-2">
        <div className="flex flex-wrap items-end gap-2">
          <Field label="מילת מפתח" className="min-w-40 flex-1"><Input value={newRule.keyword} onChange={(e) => setNewRule({ ...newRule, keyword: e.target.value })} placeholder="למשל: שופרסל" /></Field>
          <Field label="קטגוריה" className="min-w-40 flex-1"><Select value={newRule.categoryId} onChange={(e) => setNewRule({ ...newRule, categoryId: e.target.value })}>{cats.list.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}</Select></Field>
          <Button onClick={() => { if (!newRule.keyword.trim()) return; update((st) => ({ ...st, rules: [{ id: uid(), keyword: newRule.keyword.trim(), categoryId: newRule.categoryId, builtin: false }, ...st.rules] })); setNewRule({ ...newRule, keyword: '' }); toast('הכלל נשמר') }}><Plus size={16} />הוספת כלל</Button>
          <Button variant="outline" onClick={() => {
            let n = 0
            const sorted = [...state.rules].sort((a, b) => (a.builtin === b.builtin ? b.keyword.length - a.keyword.length : a.builtin ? 1 : -1))
            update((st) => ({ ...st, transactions: st.transactions.map((t) => { if (t.splits?.length) return t; const d = (t.description || '').toLowerCase(); const r = sorted.find((r) => d.includes(r.keyword.toLowerCase())); if (r && r.categoryId !== t.categoryId && cats.get(r.categoryId).type === t.type) { n++; return { ...t, categoryId: r.categoryId } } return t }) }))
            setTimeout(() => toast(`הכללים הוחלו על כל העסקאות`), 50)
          }}><Sparkles size={16} />החלה על עסקאות קיימות</Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {userRules.map((r) => (
            <span key={r.id} className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 py-1 pe-1 ps-3 text-xs font-semibold text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
              "{r.keyword}" ← {cats.get(r.categoryId).emoji} {cats.get(r.categoryId).name}
              <button onClick={() => update((st) => ({ ...st, rules: st.rules.filter((x) => x.id !== r.id) }))} className="rounded-full p-1 hover:bg-indigo-100 cursor-pointer dark:hover:bg-indigo-500/20"><Trash2 size={12} /></button>
            </span>
          ))}
          {!userRules.length && <span className="text-sm text-slate-500">עוד אין כללים אישיים — אפשר להוסיף כאן או ישירות מהעלאת קובץ.</span>}
        </div>
        <button onClick={() => setShowBuiltin(!showBuiltin)} className="mt-3 text-xs font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer">{showBuiltin ? 'הסתרת' : 'הצגת'} {builtin.length} כללים מובנים (רשתות ישראליות)</button>
        {showBuiltin && <div className="mt-2 flex flex-wrap gap-1.5">{builtin.map((r) => <Badge key={r.id}>{r.keyword} ← {cats.get(r.categoryId).emoji}</Badge>)}</div>}
      </Card>

      <Card title="קטגוריות" icon={Tags} className="lg:col-span-2" action={<Button size="sm" variant="soft" onClick={() => setCatEdit({ id: 'c_' + uid(), name: '', emoji: '✨', color: COLOR_CHOICES[0], type: 'expense', isNew: true })}><Plus size={15} />קטגוריה חדשה</Button>}>
        {['expense', 'income'].map((type) => (
          <div key={type} className="mb-3">
            <div className="mb-2 text-xs font-bold text-slate-500">{type === 'expense' ? 'הוצאות' : 'הכנסות'}</div>
            <div className="flex flex-wrap gap-2">
              {cats.list.filter((c) => c.type === type).map((c) => (
                <button key={c.id} onClick={() => setCatEdit({ ...c })} className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold transition hover:-translate-y-0.5 cursor-pointer" style={{ borderColor: c.color + '55', background: c.color + '14' }}>
                  <span>{c.emoji}</span><span className="text-slate-700 dark:text-slate-200">{c.name}</span><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </Card>

      {catEdit && (
        <Modal open onClose={() => setCatEdit(null)} title={catEdit.isNew ? 'קטגוריה חדשה' : 'עריכת קטגוריה'}
          footer={<div className="flex gap-2">
            <Button className="flex-1" onClick={() => { if (!catEdit.name) return; const { isNew, ...c } = catEdit; update((st) => ({ ...st, categories: isNew ? [...st.categories, c] : st.categories.map((x) => x.id === c.id ? c : x) })); setCatEdit(null) }}>שמירה</Button>
            {!catEdit.isNew && <Button variant="danger" onClick={() => { if (state.transactions.some((t) => t.categoryId === catEdit.id)) return toast('יש עסקאות בקטגוריה — העבירו אותן קודם', 'err'); update((st) => ({ ...st, categories: st.categories.filter((x) => x.id !== catEdit.id) })); setCatEdit(null) }}><Trash2 size={15} /></Button>}
          </div>}>
          <div className="grid grid-cols-4 gap-3">
            <Field label="אימוג׳י"><Input className="text-center text-xl" value={catEdit.emoji} onChange={(e) => setCatEdit({ ...catEdit, emoji: e.target.value })} /></Field>
            <Field label="שם" className="col-span-3"><Input value={catEdit.name} onChange={(e) => setCatEdit({ ...catEdit, name: e.target.value })} /></Field>
            {catEdit.isNew && <Field label="סוג" className="col-span-4"><Select value={catEdit.type} onChange={(e) => setCatEdit({ ...catEdit, type: e.target.value })}><option value="expense">הוצאה</option><option value="income">הכנסה</option></Select></Field>}
            <div className="col-span-4">
              <span className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-500"><Palette size={13} />צבע</span>
              <div className="flex flex-wrap gap-2">{COLOR_CHOICES.map((c) => <button key={c} onClick={() => setCatEdit({ ...catEdit, color: c })} className={cx('h-8 w-8 rounded-full transition cursor-pointer', catEdit.color === c && 'ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900')} style={{ background: c }} />)}</div>
            </div>
            {catEdit.type === 'expense' && <div className="col-span-4"><Toggle checked={!!catEdit.fixed} onChange={(v) => setCatEdit({ ...catEdit, fixed: v })} label="חשבון קבוע (נבדק לחריגות מול הממוצע)" /></div>}
          </div>
        </Modal>
      )}
    </div>
  )
}
