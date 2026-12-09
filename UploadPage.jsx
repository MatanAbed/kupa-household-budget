import { useMemo, useRef, useState } from 'react'
import { UploadCloud, FileText, FileSpreadsheet, ClipboardPaste, Wand2, CheckCheck, TriangleAlert, Loader2, Image as ImageIcon, Keyboard, X, Copy, CreditCard, Landmark } from 'lucide-react'
import { useStore, useCategories } from '../lib/store'
import { Card, Button, Field, Input, Select, Segmented, Modal, Badge, Money, Toggle, cx } from '../components/ui'
import { fileToRows, detectHeader, mapColumns, rowsToCandidates, pdfToLines, findNetPay, textToRows, COL_LABELS, getPdfjs } from '../lib/parsers'
import { ocrImage, ocrPdf } from '../lib/ocr'
import { categorize, txHash } from '../lib/calc'
import { currentMonth, addMonths, monthLabel, METHODS, uid, fmt, fmtDate, todayISO } from '../lib/format'
import { ONE_TIME_CATEGORIES } from '../lib/categories'

export default function UploadPage() {
  const [tab, setTab] = useState('payslip')
  return (
    <div className="space-y-5">
      <div className="scroll-thin -mx-1 overflow-x-auto px-1">
        <Segmented value={tab} onChange={setTab} options={[
          { value: 'payslip', label: '💼 תלוש משכורת' }, { value: 'statement', label: '💳 פירוט אשראי / עו״ש' }, { value: 'paste', label: '📋 הדבקת טבלה' }]} />
      </div>
      {tab === 'payslip' && <Payslip />}
      {tab === 'statement' && <Statement />}
      {tab === 'paste' && <Statement paste />}
    </div>
  )
}

function DropZone({ accept, onFiles, title, hint, icon: Icon = UploadCloud, busy, busyText }) {
  const ref = useRef()
  const [over, setOver] = useState(false)
  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]) }}
      onClick={() => ref.current.click()}
      className={cx('group relative flex cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-3xl border-2 border-dashed px-6 py-12 text-center transition',
        over ? 'scale-[1.01] border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10' : 'border-slate-300 bg-gradient-to-br from-white to-slate-50 hover:border-indigo-400 dark:border-slate-700 dark:from-slate-900 dark:to-slate-900/40')}>
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gradient-to-br from-emerald-300/30 to-indigo-400/30 blur-2xl" />
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/30 transition group-hover:-translate-y-1">
        {busy ? <Loader2 size={30} className="animate-spin" /> : <Icon size={30} />}
      </div>
      <div className="relative text-lg font-extrabold text-slate-800 dark:text-white">{busy ? busyText || 'קורא את הקובץ…' : title}</div>
      <div className="relative max-w-md text-sm text-slate-500 dark:text-slate-400">{hint}</div>
      <input ref={ref} type="file" className="hidden" accept={accept} multiple onChange={(e) => { if (e.target.files.length) onFiles([...e.target.files]); e.target.value = '' }} />
    </div>
  )
}

/* ---------------- תלוש משכורת ---------------- */
function Payslip() {
  const { state, addTransactions, update, toast } = useStore()
  const partners = state.settings.partners
  const [partnerId, setPartnerId] = useState(partners[0].id)
  const [month, setMonth] = useState(addMonths(currentMonth(), new Date().getDate() < 15 ? -1 : 0))
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(null)

  const [busyText, setBusyText] = useState('')
  const onOcrProgress = (m) => { if (m.status === 'recognizing text') setBusyText(`מזהה טקסט (OCR)… ${Math.round(m.progress * 100)}%`); else if (m.status) setBusyText('טוען מנוע זיהוי טקסט בעברית…') }
  const handle = async (files) => {
    const f = files[0]
    setBusy(true); setBusyText('קורא את הקובץ…')
    try {
      const isImage = f.type.startsWith('image/')
      let lines = isImage ? [] : await pdfToLines(f)
      let res = findNetPay(lines)
      let usedOcr = false
      if (isImage || !res.best) {
        // תלוש סרוק / תמונה → OCR מקומי
        try {
          setBusyText('טוען מנוע זיהוי טקסט בעברית…')
          const ocrLines = isImage ? await ocrImage(f, onOcrProgress) : await ocrPdf(f, getPdfjs, onOcrProgress)
          const r2 = findNetPay(ocrLines)
          if (r2.best || !lines.length) { lines = ocrLines; res = r2; usedOcr = true }
        } catch (e) { console.warn('OCR failed', e) }
      }
      if (res.month) setMonth(res.month)
      setConfirm({
        amount: res.best ? String(res.best) : '', candidates: res.candidates, fileName: f.name, lines, detectedMonth: res.month,
        image: isImage ? URL.createObjectURL(f) : null,
        note: res.best ? `זוהה ${usedOcr ? 'בסריקת OCR ' : ''}לפי "${res.candidates[0].keyword}" — בדקו שהסכום נכון` : usedOcr ? 'הסריקה לא מצאה את "נטו לתשלום" בוודאות — הקלידו את הסכום ידנית.' : 'לא זוהה סכום נטו — הקלידו ידנית.',
      })
    } catch (e) {
      console.error(e); setConfirm({ amount: '', candidates: [], fileName: f.name, note: 'לא הצלחנו לקרוא את הקובץ — אפשר להקליד את הסכום ידנית.' })
    } finally { setBusy(false) }
  }

  const existing = state.transactions.filter((t) => t.type === 'income' && t.categoryId === 'salary' && t.partnerId === partnerId && t.date.startsWith(month))
  const save = (replace) => {
    const amount = Number(String(confirm.amount).replace(/[^\d.]/g, ''))
    if (!amount) return toast('נא להזין סכום נטו', 'err')
    const p = partners.find((x) => x.id === partnerId)
    const tx = { id: uid(), date: `${month}-10`, amount, type: 'income', categoryId: 'salary', description: `משכורת ${p.name} - ${monthLabel(month)}`, method: 'transfer', oneTime: false, partnerId, source: 'payslip', gross: Number(confirm.gross) || undefined }
    if (replace) update((s) => ({ ...s, transactions: [tx, ...s.transactions.filter((t) => !existing.some((e) => e.id === t.id))] }))
    else addTransactions([tx])
    toast(`תלוש של ${p.name} נשמר: ${fmt(amount)} 💼`); setConfirm(null)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card title="שיוך התלוש" icon={FileText} subtitle="הכל נכנס לקופה המשותפת — השיוך רק למעקב">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {partners.map((p) => (
              <button key={p.id} onClick={() => setPartnerId(p.id)} className={cx('rounded-2xl border-2 p-4 text-center font-bold transition cursor-pointer', partnerId === p.id ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300')}>
                <div className="mb-1 text-2xl">{p.id === 'p1' ? '🧑' : '🧑‍🦱'}</div>{p.name}
              </button>
            ))}
          </div>
          <Field label="חודש המשכורת"><Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
          {existing.length > 0 && <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200"><TriangleAlert size={15} className="shrink-0" />כבר קיימת משכורת ל{partners.find((p) => p.id === partnerId).name} ב{monthLabel(month)} (<Money value={existing[0].amount} />). אפשר להחליף אותה בשמירה.</div>}
          <Button variant="outline" className="w-full" onClick={() => setConfirm({ amount: '', candidates: [], note: 'הזנה מהירה' })}><Keyboard size={16} />הזנה מהירה בלי קובץ</Button>
        </div>
      </Card>
      <div className="lg:col-span-2">
        <DropZone accept=".pdf,image/*" onFiles={handle} busy={busy} busyText={busyText} icon={FileText} title="גררו לכאן תלוש משכורת (PDF או תמונה)"
          hint='נזהה אוטומטית את שכר הנטו לפי "נטו לתשלום", "סה״כ לתשלום" או "שכר נטו" — גם בתלוש סרוק או בצילום (OCR בעברית שרץ במחשב). תמיד תוכלו לאשר או לתקן לפני השמירה.' />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {['🔒 הקריאה מתבצעת בדפדפן בלבד', '🧠 זיהוי מילות מפתח בעברית', '📷 OCR לתלושים סרוקים וצילומים'].map((t) => <div key={t} className="rounded-2xl bg-white p-3 text-center text-xs font-semibold text-slate-600 shadow-sm dark:bg-slate-900 dark:text-slate-300">{t}</div>)}
        </div>
      </div>
      {confirm && (
        <Modal open onClose={() => setConfirm(null)} title="אישור תלוש משכורת"
          footer={<div className="flex flex-wrap gap-2">{existing.length > 0 ? <><Button variant="success" className="flex-1" onClick={() => save(true)}>החלפת הקיים</Button><Button variant="outline" onClick={() => save(false)}>הוספה בנוסף</Button></> : <Button variant="success" className="flex-1" onClick={() => save(false)}>שמירה לקופה המשותפת</Button>}</div>}>
          <div className="space-y-4">
            {confirm.fileName && <div className="flex items-center gap-2 text-sm text-slate-500"><FileText size={16} />{confirm.fileName}</div>}
            {confirm.image && <img src={confirm.image} alt="תלוש" className="max-h-72 w-full rounded-xl object-contain ring-1 ring-slate-200 dark:ring-slate-700" />}
            <div className={cx('rounded-xl p-3 text-sm', confirm.amount ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200')}>{confirm.amount ? '✨ ' : '✍️ '}{confirm.note}</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="בן/בת זוג"><Select value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>{partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
              <Field label="חודש" hint={confirm.detectedMonth ? `זוהה בתלוש: ${monthLabel(confirm.detectedMonth)}` : null}><Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
            </div>
            <Field label="שכר נטו לתשלום (₪)"><Input autoFocus inputMode="decimal" className="h-14 text-2xl font-black" value={confirm.amount} onChange={(e) => setConfirm({ ...confirm, amount: e.target.value })} /></Field>
            {confirm.candidates?.length > 1 && (
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-slate-500">סכומים נוספים שזוהו ליד מילות מפתח:</span>
                <div className="flex flex-wrap gap-1.5">{confirm.candidates.map((c) => <button key={c.value} onClick={() => setConfirm({ ...confirm, amount: String(c.value) })} className={cx('rounded-full border px-2.5 py-1 text-xs font-semibold cursor-pointer', String(c.value) === String(confirm.amount) ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300')}><span className="money">{fmt(c.value, true)}</span> · {c.keyword}</button>)}</div>
              </div>
            )}
            <Field label="ברוטו (לא חובה)"><Input inputMode="decimal" value={confirm.gross || ''} onChange={(e) => setConfirm({ ...confirm, gross: e.target.value })} /></Field>
            {confirm.lines?.length > 0 && <details className="text-xs text-slate-500"><summary className="cursor-pointer font-semibold">הצגת הטקסט שזוהה בקובץ</summary><pre className="scroll-thin mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 dark:bg-slate-800">{confirm.lines.join('\n')}</pre></details>}
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ---------------- פירוט אשראי / עו"ש / הדבקה ---------------- */
function Statement({ paste }) {
  const { state, addTransactions, update, toast } = useStore()
  const cats = useCategories()
  const [kind, setKind] = useState('auto')
  const [provider, setProvider] = useState('')
  const [owner, setOwner] = useState('')
  const [busy, setBusy] = useState(false)
  const [sheet, setSheet] = useState(null) // { rows, headerIdx, map, fileName }
  const [rows, setRows] = useState([])
  const [text, setText] = useState('')
  const [ruleFor, setRuleFor] = useState(null)

  const hashes = useMemo(() => new Set(state.transactions.map(txHash)), [state.transactions])

  const build = (sh, k = kind) => {
    const { list, kind: eff } = rowsToCandidates(sh.rows, sh.headerIdx, sh.map, k)
    const seenInFile = new Set()
    setRows(list.map((c, i) => {
      let categoryId = categorize(c.description, state.rules)
      if (!categoryId || cats.get(categoryId).type !== c.type) categoryId = c.type === 'income' ? (/משכורת|משכ/.test(c.description) ? 'salary' : 'refund') : 'other'
      const h = txHash(c)
      const dup = hashes.has(h) || seenInFile.has(h)
      seenInFile.add(h)
      return { ...c, key: i, categoryId, oneTime: ONE_TIME_CATEGORIES.includes(categoryId) || (c.installment && c.amount * c.installment.total > 1500 && ['furniture', 'home'].includes(categoryId)), include: !dup && !c.cardCharge, dup, touched: false }
    }))
    setSheet({ ...sh, effKind: eff })
  }

  const loadRows = (allRows, fileName) => {
    const headerIdx = detectHeader(allRows)
    const map = mapColumns(allRows[headerIdx] || [])
    build({ rows: allRows, headerIdx, map, fileName })
  }

  const onFiles = async (files) => {
    setBusy(true)
    try {
      const sheets = []
      for (const f of files) (await fileToRows(f)).forEach((s) => sheets.push({ ...s, fileName: f.name }))
      // בחירת הגיליון עם הכי הרבה שורות תאריך
      const best = sheets.map((s) => { const h = detectHeader(s.rows); return { ...s, h, n: rowsToCandidates(s.rows, h, mapColumns(s.rows[h] || []), kind).list.length } }).sort((a, b) => b.n - a.n)[0]
      if (!best || !best.n) { toast('לא נמצאו עסקאות בקובץ — בדקו את מיפוי העמודות', 'err'); if (best) loadRows(best.rows, best.fileName); return }
      loadRows(best.rows, `${best.fileName}${sheets.length > 1 ? ` · ${best.name}` : ''}`)
    } catch (e) { console.error(e); toast('שגיאה בקריאת הקובץ', 'err') } finally { setBusy(false) }
  }

  const setMap = (key, idx) => build({ ...sheet, map: { ...sheet.map, [key]: Number(idx) } })
  const setHeader = (idx) => { const map = mapColumns(sheet.rows[idx] || []); build({ ...sheet, headerIdx: idx, map }) }
  const patch = (key, p) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)))

  const saveRule = (keyword, categoryId) => {
    if (!keyword.trim()) return
    update((s) => ({ ...s, rules: [{ id: uid(), keyword: keyword.trim(), categoryId, builtin: false }, ...s.rules] }))
    setRows((rs) => rs.map((r) => (!r.touched || r.key === ruleFor?.key) && r.description.toLowerCase().includes(keyword.trim().toLowerCase()) && cats.get(categoryId).type === r.type ? { ...r, categoryId, oneTime: ONE_TIME_CATEGORIES.includes(categoryId) || r.oneTime } : r))
    toast(`כלל נשמר: "${keyword}" ← ${cats.get(categoryId).name}`); setRuleFor(null)
  }

  const doImport = () => {
    const sel = rows.filter((r) => r.include)
    if (!sel.length) return toast('לא נבחרו עסקאות', 'err')
    const label = provider || (sheet.effKind === 'bank' ? 'עו״ש' : 'אשראי')
    addTransactions(sel.map((r) => ({
      id: uid(), date: r.date, amount: r.amount, type: r.type, categoryId: r.categoryId, description: r.description, method: r.method,
      oneTime: !!r.oneTime, partnerId: owner, source: 'import', account: label, installment: r.installment ? { ...r.installment, totalAmount: Math.round(r.amount * r.installment.total) } : undefined,
    })))
    toast(`יובאו ${sel.length} עסקאות 🎉`); setRows([]); setSheet(null); setText('')
  }

  const selected = rows.filter((r) => r.include)
  const selExp = selected.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0)
  const selInc = selected.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0)
  const header = sheet ? sheet.rows[sheet.headerIdx] || [] : []

  return (
    <div className="space-y-5">
      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="סוג הקובץ">
            <Segmented size="sm" value={kind} onChange={(v) => { setKind(v); if (sheet) build(sheet, v) }} options={[{ value: 'auto', label: '✨ אוטומטי' }, { value: 'credit', label: '💳 אשראי' }, { value: 'bank', label: '🏦 עו״ש' }]} />
          </Field>
          <Field label="מקור / כרטיס">
            <Select value={provider} onChange={(e) => setProvider(e.target.value)}>
              <option value="">— בחרו —</option>
              {['כאל', 'מקס', 'ישראכרט', 'אמריקן אקספרס', 'דיינרס', 'לאומי', 'הפועלים', 'דיסקונט', 'מזרחי טפחות', 'הבינלאומי', 'One Zero', 'אחר'].map((p) => <option key={p}>{p}</option>)}
            </Select>
          </Field>
          <Field label="של מי הכרטיס / החשבון">
            <Select value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option value="">🏡 משותף</option>
              {state.settings.partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
        </div>
      </Card>

      {!sheet && (paste ? (
        <Card title="הדבקת טבלה" icon={ClipboardPaste} subtitle="העתיקו שורות מאתר הבנק / חברת האשראי או מאקסל והדביקו כאן (כולל שורת הכותרות)">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} dir="auto" placeholder={'תאריך עסקה\tשם בית העסק\tסכום חיוב\tפירוט נוסף\n05/11/2026\tשופרסל דיל\t412.30\t\n08/11/2026\tאיקאה נתניה\t1,150.00\tתשלום 2 מתוך 6'}
            className="scroll-thin w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 font-mono text-sm outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
          <div className="mt-3 flex justify-end"><Button onClick={() => { const r = textToRows(text); if (!r.length) return toast('לא זוהתה טבלה', 'err'); loadRows(r, 'טבלה מודבקת') }}><Wand2 size={16} />ניתוח הטבלה</Button></div>
        </Card>
      ) : (
        <>
          <DropZone accept=".xlsx,.xls,.csv,.txt" onFiles={onFiles} busy={busy} icon={FileSpreadsheet} title="גררו לכאן פירוט אשראי או תנועות עו״ש"
            hint="Excel (‎.xlsx / .xls‎) או CSV מכאל, מקס, ישראכרט וכל הבנקים. נזהה עמודות, תשלומים, הוראות קבע והעברות ביט/פייבוקס — ותאשרו לפני השמירה." />
          <div className="grid gap-3 sm:grid-cols-3">
            {[[CreditCard, 'תשלומים', '"תשלום 2 מתוך 6" מזוהה אוטומטית — נכנס רק החיוב החודשי'], [Landmark, 'מניעת כפל', 'חיובי כרטיס אשראי בעו״ש מסומנים ולא נספרים פעמיים'], [Copy, 'כפילויות', 'עסקאות שכבר קיימות לא ייובאו שוב']].map(([I, t, d]) => (
              <div key={t} className="flex gap-3 rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-900"><I size={20} className="shrink-0 text-indigo-500" /><div><div className="text-sm font-bold text-slate-700 dark:text-slate-200">{t}</div><div className="text-xs text-slate-500">{d}</div></div></div>
            ))}
          </div>
        </>
      ))}

      {sheet && (
        <Card title={`תצוגה מקדימה · ${sheet.fileName}`} icon={CheckCheck} subtitle={`זוהה כ${sheet.effKind === 'bank' ? 'תנועות עו״ש' : 'פירוט אשראי'} · ${rows.length} שורות`}
          action={<Button variant="ghost" size="sm" onClick={() => { setSheet(null); setRows([]) }}><X size={15} />ביטול</Button>}>
          <details className="mb-4 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/50">
            <summary className="cursor-pointer text-sm font-semibold text-slate-600 dark:text-slate-300">⚙️ מיפוי עמודות (אם משהו לא זוהה נכון)</summary>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Field label="שורת כותרות"><Select className="h-9 text-xs" value={sheet.headerIdx} onChange={(e) => setHeader(Number(e.target.value))}>{sheet.rows.slice(0, 40).map((r, i) => <option key={i} value={i}>שורה {i + 1}: {r.filter(Boolean).slice(0, 3).join(' | ').slice(0, 40)}</option>)}</Select></Field>
              {Object.keys(COL_LABELS).map((k) => (
                <Field key={k} label={COL_LABELS[k]}><Select className="h-9 text-xs" value={sheet.map[k]} onChange={(e) => setMap(k, e.target.value)}><option value={-1}>— ללא —</option>{header.map((h, i) => <option key={i} value={i}>{String(h || `עמודה ${i + 1}`)}</option>)}</Select></Field>
              ))}
            </div>
          </details>

          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
            <button className="font-semibold text-indigo-600 cursor-pointer dark:text-indigo-400" onClick={() => setRows((rs) => rs.map((r) => ({ ...r, include: true })))}>סימון הכל</button>
            <button className="font-semibold text-slate-500 cursor-pointer" onClick={() => setRows((rs) => rs.map((r) => ({ ...r, include: false })))}>ניקוי</button>
            <span className="text-slate-400">|</span>
            <span className="text-slate-500">נבחרו {selected.length} · הוצאות <Money value={selExp} className="font-bold text-rose-500" /> · הכנסות <Money value={selInc} className="font-bold text-emerald-600" /></span>
            {rows.some((r) => r.dup) && <Badge color="amber">{rows.filter((r) => r.dup).length} כפילויות לא סומנו</Badge>}
            {rows.some((r) => r.cardCharge) && <Badge color="sky">{rows.filter((r) => r.cardCharge).length} חיובי כרטיס אשראי לא סומנו</Badge>}
          </div>

          <div className="scroll-thin max-h-[60vh] overflow-auto rounded-2xl border border-slate-100 dark:border-slate-800">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <tr><th className="p-2.5 w-8"></th><th className="p-2.5 text-right">תאריך</th><th className="p-2.5 text-right">תיאור</th><th className="p-2.5 text-right">סכום</th><th className="p-2.5 text-right">קטגוריה</th><th className="p-2.5 text-right">חד-פעמי</th><th className="p-2.5 text-right">כלל</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((r) => (
                  <tr key={r.key} className={cx('transition', !r.include && 'opacity-45', r.dup && 'bg-amber-50/50 dark:bg-amber-500/5')}>
                    <td className="p-2.5"><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={r.include} onChange={(e) => patch(r.key, { include: e.target.checked })} /></td>
                    <td className="num whitespace-nowrap p-2.5 text-slate-500">{fmtDate(r.date)}</td>
                    <td className="p-2.5">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{r.description}</div>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        <span className="text-[11px] text-slate-400">{METHODS[r.method]?.emoji} {METHODS[r.method]?.label}</span>
                        {r.installment && <Badge color="sky">תשלום {r.installment.n}/{r.installment.total}</Badge>}
                        {r.dup && <Badge color="amber">כבר קיים</Badge>}
                        {r.cardCharge && <Badge color="sky">חיוב כרטיס אשראי</Badge>}
                      </div>
                    </td>
                    <td className={cx('whitespace-nowrap p-2.5 font-bold', r.type === 'income' ? 'text-emerald-600' : 'text-slate-800 dark:text-slate-100')}><Money value={r.type === 'income' ? r.amount : -r.amount} signed decimals /></td>
                    <td className="p-2.5">
                      <select value={r.categoryId} onChange={(e) => patch(r.key, { categoryId: e.target.value, touched: true, oneTime: ONE_TIME_CATEGORIES.includes(e.target.value) || r.oneTime })}
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" style={{ borderInlineStartColor: cats.get(r.categoryId).color, borderInlineStartWidth: 4 }}>
                        {(r.type === 'income' ? cats.income : cats.expense).map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
                      </select>
                    </td>
                    <td className="p-2.5"><input type="checkbox" className="h-4 w-4 accent-amber-500" checked={!!r.oneTime} onChange={(e) => patch(r.key, { oneTime: e.target.checked })} /></td>
                    <td className="p-2.5"><button title="שמירת כלל סיווג" onClick={() => setRuleFor({ key: r.key, keyword: r.description.split(/\s+/).slice(0, 2).join(' '), categoryId: r.categoryId })} className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer dark:hover:bg-indigo-500/10"><Wand2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">💡 לחצו על ✨ כדי לשמור כלל: מעכשיו כל עסקה עם המילה הזו תסווג אוטומטית.</p>
            <Button size="lg" variant="success" onClick={doImport}><CheckCheck size={18} />ייבוא {selected.length} עסקאות</Button>
          </div>
        </Card>
      )}

      {ruleFor && (
        <Modal open onClose={() => setRuleFor(null)} title="כלל סיווג אוטומטי" footer={<Button className="w-full" onClick={() => saveRule(ruleFor.keyword, ruleFor.categoryId)}>שמירת כלל והחלה על הטבלה</Button>}>
          <div className="space-y-3">
            <Field label="אם התיאור מכיל את המילה"><Input value={ruleFor.keyword} onChange={(e) => setRuleFor({ ...ruleFor, keyword: e.target.value })} /></Field>
            <Field label="סווג תמיד כ…"><Select value={ruleFor.categoryId} onChange={(e) => setRuleFor({ ...ruleFor, categoryId: e.target.value })}>{cats.list.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}</Select></Field>
            <div className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-200">"מעכשיו כל עסקה עם המילה '<b>{ruleFor.keyword}</b>' תסווג אוטומטית כ{cats.get(ruleFor.categoryId).name}"</div>
          </div>
        </Modal>
      )}
    </div>
  )
}
