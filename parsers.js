import * as XLSX from 'xlsx'
import Papa from 'papaparse'
import { pad, HEB_MONTHS } from './format'

/* ---------- קריאת קבצים ---------- */
function readAsText(file, encoding) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(file, encoding) })
}
export async function readTextSmart(file) {
  let t = await readAsText(file, 'utf-8')
  if ((t.match(/�/g) || []).length > 3) t = await readAsText(file, 'windows-1255') // קבצים ישנים מהבנקים
  return t
}

export async function fileToRows(file) {
  const name = file.name.toLowerCase()
  if (name.endsWith('.csv') || name.endsWith('.txt') || file.type === 'text/csv') {
    const text = await readTextSmart(file)
    return [{ name: file.name, rows: textToRows(text) }]
  }
  const buf = await file.arrayBuffer()
  let wb
  try { wb = XLSX.read(buf, { type: 'array', cellDates: true }) } catch {
    // חלק מהבנקים מייצאים HTML עם סיומת xls
    const text = new TextDecoder('utf-8').decode(buf)
    wb = XLSX.read(text, { type: 'string', cellDates: true })
  }
  return wb.SheetNames.map((n) => ({ name: n, rows: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }) })).filter((s) => s.rows.length)
}

export function textToRows(text) {
  const res = Papa.parse(text.trim(), { skipEmptyLines: true, delimiter: '' })
  return res.data
}

/* ---------- זיהוי עמודות ---------- */
const norm = (s) => String(s ?? '').replace(/[‎‏"'״׳\s]+/g, ' ').trim().toLowerCase()
const H = {
  date: ['תאריך עסקה', 'תאריך רכישה', 'תאריך העסקה', 'תאריך', 'date', 'יום ערך'],
  description: ['שם בית העסק', 'שם בית עסק', 'בית העסק', 'בית עסק', 'תיאור הפעולה', 'תיאור', 'תאור', 'פרטים', 'הפעולה', 'description', 'שם העסק', 'merchant'],
  charge: ['סכום חיוב', 'סכום החיוב', 'סכום לחיוב', 'חיוב בש ח', 'סכום חיוב ₪'],
  amount: ['סכום העסקה', 'סכום עסקה', 'סכום מקורי', 'סכום', 'amount'],
  debit: ['חובה', 'בחובה', 'סכום חובה', 'משיכה', 'debit'],
  credit: ['זכות', 'בזכות', 'סכום זכות', 'הפקדה', 'credit'],
  notes: ['פירוט נוסף', 'הערות', 'סוג עסקה', 'פירוט', 'אסמכתא נוספת', 'תשלומים', 'notes'],
}
export const COL_LABELS = { date: 'תאריך', description: 'תיאור / בית עסק', charge: 'סכום חיוב', amount: 'סכום', debit: 'חובה', credit: 'זכות', notes: 'פירוט נוסף' }

function findCol(header, keys, used) {
  const h = header.map(norm)
  for (const k of keys) { const i = h.findIndex((x, idx) => !used.has(idx) && x === norm(k)); if (i >= 0) return i }
  for (const k of keys) { const i = h.findIndex((x, idx) => !used.has(idx) && x.includes(norm(k)) && !x.includes('יתרה')); if (i >= 0) return i }
  return -1
}

export function detectHeader(rows) {
  let best = { idx: 0, score: -1 }
  const all = Object.values(H).flat().map(norm)
  rows.slice(0, 40).forEach((r, idx) => {
    const cells = r.map(norm).filter(Boolean)
    const score = cells.filter((c) => all.some((k) => c === k || c.includes(k))).length
    if (score > best.score) best = { idx, score }
  })
  return best.score >= 2 ? best.idx : 0
}

export function mapColumns(header) {
  const used = new Set(); const map = {}
  for (const key of ['date', 'description', 'charge', 'debit', 'credit', 'amount', 'notes']) {
    const i = findCol(header, H[key], used)
    map[key] = i
    if (i >= 0) used.add(i)
  }
  return map
}

/* ---------- ערכים ---------- */
export function parseDate(v) {
  if (v == null || v === '') return null
  if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`
  if (typeof v === 'number' && v > 20000 && v < 80000) { // מספר סידורי של אקסל
    const d = new Date(Math.round((v - 25569) * 86400000))
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
  }
  const s = String(v).trim()
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/)
  if (m) { let y = Number(m[3]); if (y < 100) y += 2000; return `${y}-${pad(m[2])}-${pad(m[1])}` }
  return null
}

export function parseAmount(v) {
  if (typeof v === 'number') return v
  if (v == null) return NaN
  let s = String(v).replace(/[‎‏₪$€\s]|ש"ח|ש״ח|NIS/gi, '').replace(/,/g, '')
  let neg = false
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1) }
  if (s.endsWith('-')) { neg = true; s = s.slice(0, -1) }
  if (s.startsWith('-')) { neg = !neg; s = s.slice(1) }
  const n = parseFloat(s)
  return isNaN(n) ? NaN : neg ? -n : n
}

export function detectInstallment(cells) {
  const text = cells.map((c) => String(c ?? '')).join(' | ')
  let m = text.match(/תשלום\s*(\d{1,2})\s*(?:מתוך|מ-|מ|\/|מתוך:)\s*(\d{1,2})/)
  if (!m) m = text.match(/(\d{1,2})\s*מתוך\s*(\d{1,2})/)
  if (!m) m = text.match(/(?:תשלומים|installment)[^\d]{0,6}(\d{1,2})\s*\/\s*(\d{1,2})/i)
  if (m) { const n = Number(m[1]); const total = Number(m[2]); if (n >= 1 && total >= 2 && n <= total && total <= 72) return { n, total } }
  return null
}

const CARD_CHARGE = /(ישראכרט|כאל|כרטיסי אשראי|מקס איט|max|לאומי קארד|ויזה|visa|מסטרקארד|דיינרס|אמריקן אקספרס|כ\.א\.ל)/i
export function detectMethod(desc, kind) {
  const d = desc || ''
  if (/ביט|bit\b|פייבוקס|paybox|pepper pay/i.test(d)) return 'bit'
  if (/הו"ק|הו״ק|הוראת קבע|הוק /.test(d)) return 'standing'
  if (/משיכת מזומן|כספומט|מזומן|atm/i.test(d)) return 'cash'
  if (/שיק|צ'ק|צ׳ק|המחאה/.test(d)) return 'check'
  if (kind === 'bank') return 'transfer'
  return 'credit'
}

/**
 * הופך טבלה לרשימת עסקאות מועמדות
 * kind: 'credit' | 'bank' | 'auto'
 */
export function rowsToCandidates(rows, headerIdx, map, kind = 'auto') {
  const out = []
  const hasDebitCredit = map.debit >= 0 || map.credit >= 0
  const effKind = kind === 'auto' ? (hasDebitCredit ? 'bank' : 'credit') : kind
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i]
    if (!r || !r.length) continue
    const date = parseDate(r[map.date])
    if (!date) continue
    const description = String(r[map.description] ?? '').trim()
    if (/^סה.?כ|^total/i.test(description)) continue
    let amount; let type
    if (effKind === 'bank' && hasDebitCredit) {
      const deb = map.debit >= 0 ? parseAmount(r[map.debit]) : NaN
      const cre = map.credit >= 0 ? parseAmount(r[map.credit]) : NaN
      if (deb && !isNaN(deb) && Math.abs(deb) > 0) { amount = Math.abs(deb); type = 'expense' }
      else if (cre && !isNaN(cre) && Math.abs(cre) > 0) { amount = Math.abs(cre); type = 'income' }
      else continue
    } else {
      const col = map.charge >= 0 && r[map.charge] !== '' ? map.charge : map.amount
      const v = parseAmount(r[col])
      if (isNaN(v) || v === 0) continue
      if (effKind === 'bank') { type = v < 0 ? 'expense' : 'income'; amount = Math.abs(v) }
      else { type = v < 0 ? 'income' : 'expense'; amount = Math.abs(v) }
    }
    const installment = detectInstallment(r)
    const cardCharge = effKind === 'bank' && type === 'expense' && CARD_CHARGE.test(description)
    out.push({ date, description, amount: Math.round(amount * 100) / 100, type, installment, method: detectMethod(description + ' ' + (r[map.notes] ?? ''), effKind), cardCharge, notes: map.notes >= 0 ? String(r[map.notes] ?? '') : '' })
  }
  return { list: out, kind: effKind }
}

/* ---------- PDF ותלושי שכר ---------- */
let pdfjsPromise
export async function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      // מריצים את מנוע ה-PDF בתוך הדף (בלי Worker) — עובד גם כשפותחים את הקובץ ישירות מהמחשב
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs')
      globalThis.pdfjsWorker = worker
      const pdfjs = await import('pdfjs-dist')
      return pdfjs
    })()
  }
  return pdfjsPromise
}

export async function pdfToLines(file) {
  const pdfjs = await getPdfjs()
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  const lines = []
  for (let p = 1; p <= Math.min(doc.numPages, 6); p++) {
    const page = await doc.getPage(p)
    const tc = await page.getTextContent()
    const rows = {}
    for (const it of tc.items) {
      if (!it.str?.trim()) continue
      const y = Math.round(it.transform[5] / 3) * 3
      ;(rows[y] ||= []).push({ x: it.transform[4], s: it.str })
    }
    Object.keys(rows).sort((a, b) => b - a).forEach((y) => {
      lines.push(rows[y].sort((a, b) => b.x - a.x).map((o) => o.s).join(' ').replace(/\s+/g, ' ').trim())
    })
  }
  return lines
}

const rev = (s) => s.split('').reverse().join('')
const NET_KEYS = ['נטו לתשלום', 'סה"כ לתשלום', 'סה״כ לתשלום', 'סהכ לתשלום', 'שכר נטו', 'נטו בבנק', 'נטו להעברה', 'סכום בבנק', 'נטו']
const MONEY_RE = /-?\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|-?\d{3,6}(?:\.\d{1,2})?/g

export function findNetPay(lines) {
  const candidates = []
  const fixed = lines.map((l) => l.replace(/[‎‏]/g, ''))
  fixed.forEach((line, idx) => {
    NET_KEYS.forEach((k, prio) => {
      const hit = line.includes(k) || line.includes(rev(k))
      if (!hit) return
      const scan = [line, fixed[idx + 1] || '']
      scan.forEach((l, j) => {
        for (const m of l.matchAll(MONEY_RE)) {
          const v = parseFloat(m[0].replace(/,/g, ''))
          if (v >= 1000 && v <= 150000) candidates.push({ value: v, keyword: k, score: 100 - prio * 8 - j * 15 + (m[0].includes('.') ? 3 : 0) })
        }
      })
    })
  })
  const seen = new Map()
  candidates.forEach((c) => { const ex = seen.get(c.value); if (!ex || ex.score < c.score) seen.set(c.value, c) })
  const sorted = [...seen.values()].sort((a, b) => b.score - a.score || b.value - a.value)
  // חודש התלוש
  let month = null
  for (const l of fixed) {
    const m = l.match(/\b(0?[1-9]|1[0-2])\s*[/.-]\s*(20\d{2})\b/) || l.match(/\b(20\d{2})\s*[/.-]\s*(0?[1-9]|1[0-2])\b/)
    if (m) { month = m[1].length === 4 ? `${m[1]}-${pad(m[2])}` : `${m[2]}-${pad(m[1])}`; break }
    const hm = HEB_MONTHS.findIndex((n) => l.includes(n) || l.includes(rev(n)))
    const y = l.match(/20\d{2}/)
    if (hm >= 0 && y) { month = `${y[0]}-${pad(hm + 1)}`; break }
  }
  return { best: sorted[0]?.value ?? null, candidates: sorted.slice(0, 6), month }
}
