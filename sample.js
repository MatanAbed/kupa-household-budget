import { DEFAULT_CATEGORIES, DEFAULT_RULES } from './categories'
import { addMonths, currentMonth, monthsBetween, pad, todayISO, uid, daysInMonth } from './format'
import { generateRecurring } from './calc'

export const DEFAULT_CHECKLIST = [
  { id: 'payslip', label: 'הועלו שני תלושי המשכורת', emoji: '💼', kind: 'payslips' },
  { id: 'credit', label: 'הועלו פירוטי האשראי והעו״ש', emoji: '💳', kind: 'imports' },
  { id: 'rent', label: 'שולמה שכירות', emoji: '🏠', kind: 'category', categoryId: 'rent' },
  { id: 'electricity', label: 'שולם חשמל', emoji: '⚡', kind: 'category', categoryId: 'electricity', bimonthly: true },
  { id: 'arnona', label: 'שולמה ארנונה', emoji: '🏛️', kind: 'category', categoryId: 'arnona', bimonthly: true },
  { id: 'vaad', label: 'שולם ועד בית', emoji: '🏢', kind: 'category', categoryId: 'vaad' },
  { id: 'water', label: 'שולמו מים', emoji: '💧', kind: 'category', categoryId: 'water', bimonthly: true },
]

export function emptyState() {
  return {
    version: 1,
    settings: {
      partners: [{ id: 'p1', name: 'בן/בת זוג 1', color: '#6366F1' }, { id: 'p2', name: 'בן/בת זוג 2', color: '#EC4899' }],
      savingsTargetPct: 20,
      spreadBimonthly: true,
      dark: false,
      privacy: false,
      householdName: 'הקופה שלנו',
    },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    rules: DEFAULT_RULES.map((r) => ({ ...r })),
    transactions: [],
    recurring: [],
    generatedRecurring: {},
    budgets: {},
    goals: [],
    checklistTasks: DEFAULT_CHECKLIST.map((t) => ({ ...t })),
    checklist: {},
    celebrated: {},
    apartment: {
      address: '', contractStart: '', contractEnd: '', optionNoticeDate: '', optionMonths: 12, rent: 0, deposit: '',
      landlord: { name: '', phone: '', email: '', bank: '' }, meters: { electricity: '', water: '', gas: '' }, checks: [], notes: '',
    },
  }
}

// מחולל פסאודו-אקראי דטרמיניסטי
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 } }

export function sampleState() {
  const st = emptyState()
  const r = rng(42)
  const rand = (a, b) => Math.round(a + r() * (b - a))
  const pick = (arr) => arr[Math.floor(r() * arr.length)]
  const cur = currentMonth()
  const start = addMonths(cur, -6)
  const months = monthsBetween(start, cur)
  const today = todayISO()
  const tx = []
  const add = (m, day, amount, categoryId, description, extra = {}) => {
    const d = Math.min(day, daysInMonth(m))
    const date = `${m}-${pad(d)}`
    if (date > today) return
    tx.push({ id: uid(), date, amount, type: 'expense', categoryId, description, method: 'credit', oneTime: false, source: 'sample', partnerId: '', ...extra })
  }

  st.settings.partners[0].name = 'דניאל'
  st.settings.partners[1].name = 'נועה'

  // הוצאות קבועות
  st.recurring = [
    { id: 'rc_rent', name: 'שכר דירה', amount: 6200, categoryId: 'rent', frequency: 'monthly', day: 1, startMonth: start, method: 'check', active: true, type: 'expense' },
    { id: 'rc_vaad', name: 'ועד בית', amount: 250, categoryId: 'vaad', frequency: 'monthly', day: 5, startMonth: start, method: 'bit', active: true, type: 'expense' },
    { id: 'rc_net', name: 'בזק + הוט נט', amount: 129, categoryId: 'internet', frequency: 'monthly', day: 3, startMonth: start, method: 'credit', active: true, type: 'expense' },
    { id: 'rc_cell', name: 'סלולר גולן טלקום ×2', amount: 78, categoryId: 'internet', frequency: 'monthly', day: 12, startMonth: start, method: 'credit', active: true, type: 'expense' },
    { id: 'rc_netflix', name: 'נטפליקס', amount: 55, categoryId: 'subs', frequency: 'monthly', day: 8, startMonth: start, method: 'credit', active: true, type: 'expense' },
    { id: 'rc_spotify', name: 'Spotify Duo', amount: 26.9, categoryId: 'subs', frequency: 'monthly', day: 14, startMonth: start, method: 'credit', active: true, type: 'expense' },
    { id: 'rc_ins', name: 'ביטוח תכולה + בריאות', amount: 185, categoryId: 'insurance', frequency: 'monthly', day: 10, startMonth: start, method: 'standing', active: true, type: 'expense' },
    { id: 'rc_arnona', name: 'ארנונה - עיריית תל אביב', amount: 790, categoryId: 'arnona', frequency: 'bimonthly', day: 15, startMonth: addMonths(start, 1), method: 'standing', active: true, type: 'expense' },
    { id: 'rc_elec', name: 'חברת החשמל', amount: 560, categoryId: 'electricity', frequency: 'bimonthly', day: 20, startMonth: addMonths(start, 1), method: 'standing', active: true, type: 'expense' },
    { id: 'rc_water', name: 'מי אביבים', amount: 210, categoryId: 'water', frequency: 'bimonthly', day: 18, startMonth: addMonths(start, 1), method: 'standing', active: true, type: 'expense' },
    { id: 'rc_gas', name: 'סופרגז', amount: 45, categoryId: 'gas', frequency: 'monthly', day: 22, startMonth: start, method: 'credit', active: true, type: 'expense' },
  ]
  const gen = generateRecurring({ ...st, transactions: [] }, today)
  if (gen) { tx.push(...gen.transactions); st.generatedRecurring = gen.generatedRecurring }
  // וריאציה בחשבונות משתנים; החשבון האחרון גבוה בכ-35% (בשביל התובנה)
  const elec = tx.filter((t) => t.categoryId === 'electricity').sort((a, b) => a.date.localeCompare(b.date))
  elec.forEach((t, i) => { t.amount = i === elec.length - 1 && elec.length > 1 ? 790 : [540, 610, 575, 560][i % 4] })
  tx.filter((t) => t.categoryId === 'water').forEach((t, i) => { t.amount = [196, 224, 210, 188][i % 4] })
  tx.filter((t) => t.categoryId === 'gas').forEach((t) => { t.amount = rand(38, 62) })

  months.forEach((m, mi) => {
    const isFirst = mi === 0
    // משכורות
    tx.push({ id: uid(), date: `${m}-09`, amount: 12350 + rand(-150, 250), type: 'income', categoryId: 'salary', description: 'משכורת - דניאל', method: 'transfer', oneTime: false, source: 'payslip', partnerId: 'p1' })
    tx.push({ id: uid(), date: `${m}-10`, amount: 10800 + rand(-200, 200), type: 'income', categoryId: 'salary', description: 'משכורת - נועה', method: 'transfer', oneTime: false, source: 'payslip', partnerId: 'p2' })
    if (mi === 3) tx.push({ id: uid(), date: `${m}-16`, amount: 3500, type: 'income', categoryId: 'bonus', description: 'מענק ביצועים', method: 'transfer', oneTime: true, source: 'sample', partnerId: 'p1' })
    if (mi === 2) tx.push({ id: uid(), date: `${m}-21`, amount: 340, type: 'income', categoryId: 'refund', description: 'החזר מס - ביטוח לאומי', method: 'transfer', oneTime: false, source: 'sample', partnerId: 'p2' })
    // ימי "היום" בחודש הנוכחי מסוננים ב-add
    // סופר
    const superStores = ['שופרסל דיל', 'רמי לוי שיווק השקמה', 'ויקטורי', 'שופרסל אונליין', 'יוחננוף']
    for (let w = 0; w < 4; w++) add(m, 3 + w * 7 + rand(0, 2), rand(560, 940), 'groceries', pick(superStores))
    add(m, rand(1, 27), rand(60, 140), 'groceries', 'AM:PM')
    // אוכל בחוץ
    for (let k = 0; k < rand(4, 7); k++) add(m, rand(1, 28), rand(65, 260), 'eatout', pick(['וולט', 'תן ביס', 'ארומה', 'מסעדת הסלון', 'קפה לנדוור', 'פיצה האט']))
    // בילויים
    const funMul = mi === 4 ? 2.6 : 1
    for (let k = 0; k < rand(2, 4); k++) add(m, rand(1, 28), Math.round(rand(90, 320) * funMul), 'fun', pick(['לב סינמה', 'כרטיסים להופעה - eventim', 'בר במרכז', 'באולינג', 'חדר בריחה']))
    // רכב
    for (let k = 0; k < 3; k++) add(m, 4 + k * 9, rand(230, 340), 'transport', pick(['פז יילו', 'סונול', 'דור אלון', 'דלק מנטה']))
    add(m, 6, rand(40, 110), 'transport', pick(['פנגו חניה', 'רב-קו טעינה', 'Gett']), { method: 'bit' })
    // פארם
    add(m, rand(2, 26), rand(90, 260), 'pharm', pick(['סופר-פארם', 'גוד פארם']))
    // בית ותחזוקה
    add(m, rand(2, 26), rand(60, 240), 'home', pick(['ACE', 'הום סנטר', 'ביתילי']))
    // ביגוד, בריאות, מתנות
    if (r() > 0.35) add(m, rand(1, 27), rand(150, 520), 'clothes', pick(['זארה', 'H&M', 'קסטרו', 'טרמינל X']))
    if (r() > 0.5) add(m, rand(1, 27), rand(40, 180), 'health', pick(['מכבי - השתתפות עצמית', 'רופא שיניים', 'כללית מושלם']))
    if (mi === 4) { add(m, 14, 1200, 'gifts', 'מתנה לחתונה של חברים', { method: 'bit' }); add(m, 24, 2850, 'fun', 'סופ"ש באילת - מלון', { method: 'credit' }); add(m, 9, 4650, 'transport', 'מוסך - תיקון תיבת הילוכים', { method: 'credit' }); add(m, 27, 1850, 'health', 'טיפול שיניים', { method: 'credit' }) }
    else if (r() > 0.4) add(m, rand(1, 27), rand(150, 500), 'gifts', pick(['מתנת יום הולדת', 'צ׳ק לחתונה', 'שוק המתנות']), { method: 'bit' })

    // מנויים בכרטיס (לא רשומים כהוצאה קבועה) — מדגים זיהוי מנויים ועליית מחיר
    add(m, 17, 11.9, 'subs', 'APPLE.COM/BILL iCloud')
    add(m, 21, mi < 4 ? 39.9 : 44.9, 'subs', 'Disney+')
    // טלוויזיה ב-12 תשלומים (מתחיל בנובמבר) — מופיע בתחזית התזרים
    if (mi >= 5) add(m, 10, 375, 'furniture', 'KSP - טלוויזיה 65"', { oneTime: true, installment: { n: mi - 4, total: 12, totalAmount: 4500 } })
    if (mi === 5) { add(m, 13, 187, 'eatout', 'וולט - הזמנה'); add(m, 14, 187, 'eatout', 'וולט - הזמנה') }

    // הוצאות מעבר דירה וחד-פעמיות
    if (isFirst) {
      add(m, 2, 3400, 'moving', 'הובלות המוביל הזריז', { oneTime: true, method: 'bit' })
      add(m, 3, 1850, 'furniture', 'מקרר - מחסני חשמל', { oneTime: true })
      add(m, 4, 2290, 'furniture', 'מכונת כביסה - באג', { oneTime: true })
      add(m, 6, 980, 'home', 'ציוד ראשוני למטבח - ביתילי', { oneTime: true })
      add(m, 7, 640, 'moving', 'וילונות והתקנה', { oneTime: true, method: 'cash' })
      add(m, 2, 290, 'moving', 'קרטונים וחומרי אריזה', { oneTime: true })
    }
    if (mi === 1) {
      add(m, 11, 1490, 'furniture', 'שולחן אוכל + 4 כיסאות', { oneTime: true })
      add(m, 19, 760, 'home', 'מצעים ומגבות', { oneTime: true })
    }
    // ספה מאיקאה ב-6 תשלומים
    if (mi < 6) add(m, 15, 1150, 'furniture', `איקאה - ספה פינתית`, { oneTime: true, installment: { n: mi + 1, total: 6, totalAmount: 6900 } })
  })

  st.transactions = tx.sort((a, b) => b.date.localeCompare(a.date))

  // תקציבים
  const baseBudget = { rent: 6200, arnona: 400, vaad: 250, electricity: 300, water: 110, gas: 50, internet: 210, subs: 90, insurance: 185, groceries: 2600, eatout: 800, fun: 700, transport: 1100, pharm: 200, home: 250, clothes: 350, health: 150, gifts: 300, other: 200 }
  months.forEach((m) => { st.budgets[m] = { ...baseBudget } })

  // מטרות
  st.goals = [
    { id: 'g1', name: 'קרן חירום', emoji: '🛟', target: 45000, saved: 21500, color: '#10B981', deadline: `${addMonths(cur, 12)}-01` },
    { id: 'g2', name: 'חופשה ביוון', emoji: '🏝️', target: 12000, saved: 6800, color: '#0EA5E9', deadline: `${addMonths(cur, 6)}-01` },
    { id: 'g3', name: 'ספה + שטיח לסלון', emoji: '🛋️', target: 6900, saved: 6900, color: '#A78BFA', deadline: '' },
    { id: 'g4', name: 'רכב חדש', emoji: '🚙', target: 60000, saved: 8200, color: '#F59E0B', deadline: `${addMonths(cur, 30)}-01` },
  ]

  // צ'ק-ליסט: חודשים שעברו סגורים
  months.slice(0, -1).forEach((m) => { st.checklist[m] = Object.fromEntries(DEFAULT_CHECKLIST.map((t) => [t.id, true])) })
  st.checklist[cur] = { payslip: false }

  // הדירה
  const contractStart = `${start}-01`
  const endMonth = addMonths(start, 11)
  st.apartment = {
    address: 'רחוב הדוגמה 12, דירה 7, תל אביב',
    contractStart, contractEnd: `${endMonth}-${pad(daysInMonth(endMonth))}`,
    optionNoticeDate: `${addMonths(start, 9)}-01`, optionMonths: 12, rent: 6200, deposit: 'ערבות בנקאית 18,600 ₪ + שטר חוב',
    landlord: { name: 'יוסי כהן (בעל הדירה)', phone: '050-0000000', email: 'landlord@example.com', bank: 'בנק לדוגמה, סניף 000' },
    meters: { electricity: '048213', water: '1127', gas: '0335' },
    checks: Array.from({ length: 12 }, (_, i) => {
      const m = addMonths(start, i)
      return { id: uid(), number: String(5001 + i), date: `${m}-01`, amount: 6200, cleared: `${m}-01` <= today }
    }),
    notes: 'מותר לתלות תמונות. צביעה בסוף החוזה על חשבון השוכרים. מפתח רזרבי אצל השכנה מדירה 8.',
  }
  st.settings.sample = true
  return st
}
