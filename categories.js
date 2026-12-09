// פלטה עשירה ומובחנת
export const PALETTE = {
  emerald: '#10B981', teal: '#14B8A6', indigo: '#6366F1', lavender: '#A78BFA', coral: '#FB7185', amber: '#F59E0B',
  sky: '#0EA5E9', pink: '#EC4899', lime: '#84CC16', orange: '#F97316', cyan: '#06B6D4', fuchsia: '#D946EF',
  violet: '#8B5CF6', rose: '#F43F5E', yellow: '#EAB308', blue: '#3B82F6', slate: '#64748B', green: '#22C55E',
}
export const COLOR_CHOICES = Object.values(PALETTE)

export const DEFAULT_CATEGORIES = [
  // הוצאות
  { id: 'rent', name: 'שכירות', emoji: '🏠', color: PALETTE.indigo, type: 'expense', fixed: true },
  { id: 'arnona', name: 'ארנונה', emoji: '🏛️', color: PALETTE.violet, type: 'expense', fixed: true },
  { id: 'vaad', name: 'ועד בית', emoji: '🏢', color: PALETTE.lavender, type: 'expense', fixed: true },
  { id: 'electricity', name: 'חשמל', emoji: '⚡', color: PALETTE.amber, type: 'expense', fixed: true },
  { id: 'water', name: 'מים', emoji: '💧', color: PALETTE.sky, type: 'expense', fixed: true },
  { id: 'gas', name: 'גז', emoji: '🔥', color: PALETTE.orange, type: 'expense', fixed: true },
  { id: 'internet', name: 'אינטרנט וסלולר', emoji: '📶', color: PALETTE.cyan, type: 'expense', fixed: true },
  { id: 'subs', name: 'מנויים', emoji: '📺', color: PALETTE.fuchsia, type: 'expense', fixed: true },
  { id: 'insurance', name: 'ביטוחים', emoji: '🛡️', color: PALETTE.slate, type: 'expense', fixed: true },
  { id: 'groceries', name: 'סופר', emoji: '🛒', color: PALETTE.emerald, type: 'expense' },
  { id: 'eatout', name: 'אוכל בחוץ', emoji: '🍕', color: PALETTE.coral, type: 'expense' },
  { id: 'fun', name: 'בילויים', emoji: '🎉', color: PALETTE.pink, type: 'expense' },
  { id: 'transport', name: 'רכב ותחבורה', emoji: '🚗', color: PALETTE.blue, type: 'expense' },
  { id: 'pharm', name: 'פארם וטיפוח', emoji: '💊', color: PALETTE.teal, type: 'expense' },
  { id: 'home', name: 'בית ותחזוקה', emoji: '🧺', color: PALETTE.lime, type: 'expense' },
  { id: 'clothes', name: 'ביגוד', emoji: '👕', color: PALETTE.rose, type: 'expense' },
  { id: 'health', name: 'בריאות', emoji: '🩺', color: PALETTE.green, type: 'expense' },
  { id: 'gifts', name: 'מתנות ואירועים', emoji: '🎁', color: PALETTE.yellow, type: 'expense' },
  { id: 'furniture', name: 'ריהוט וחשמל לבית', emoji: '🛋️', color: PALETTE.orange, type: 'expense' },
  { id: 'moving', name: 'מעבר דירה', emoji: '📦', color: PALETTE.amber, type: 'expense' },
  { id: 'other', name: 'שונות', emoji: '🧩', color: PALETTE.slate, type: 'expense' },
  // הכנסות
  { id: 'salary', name: 'משכורת', emoji: '💼', color: PALETTE.emerald, type: 'income' },
  { id: 'bonus', name: 'בונוס / מענק', emoji: '🏆', color: PALETTE.teal, type: 'income' },
  { id: 'refund', name: 'החזרים וזיכויים', emoji: '↩️', color: PALETTE.cyan, type: 'income' },
  { id: 'other_income', name: 'הכנסה אחרת', emoji: '💰', color: PALETTE.lime, type: 'income' },
]

export const DEFAULT_RULES = [
  ['שופרסל', 'groceries'], ['רמי לוי', 'groceries'], ['ויקטורי', 'groceries'], ['יוחננוף', 'groceries'], ['טיב טעם', 'groceries'],
  ['מגה', 'groceries'], ['יינות ביתן', 'groceries'], ['אושר עד', 'groceries'], ['חצי חינם', 'groceries'], ['AM:PM', 'groceries'], ['קרפור', 'groceries'],
  ['סופר-פארם', 'pharm'], ['סופר פארם', 'pharm'], ['גוד פארם', 'pharm'], ['be ', 'pharm'],
  ['וולט', 'eatout'], ['wolt', 'eatout'], ['תן ביס', 'eatout'], ['10bis', 'eatout'], ['מסעדת', 'eatout'], ['קפה', 'eatout'], ['מקדונלד', 'eatout'], ['ארומה', 'eatout'], ['לנדוור', 'eatout'],
  ['סינמה', 'fun'], ['יס פלאנט', 'fun'], ['לב סינמה', 'fun'], ['הופעה', 'fun'], ['כרטיסים', 'fun'], ['eventim', 'fun'],
  ['פז ', 'transport'], ['דלק', 'transport'], ['סונול', 'transport'], ['דור אלון', 'transport'], ['ten ', 'transport'], ['רב-קו', 'transport'], ['רב קו', 'transport'], ['פנגו', 'transport'], ['סלופארק', 'transport'], ['gett', 'transport'], ['מוביט', 'transport'],
  ['נטפליקס', 'subs'], ['netflix', 'subs'], ['spotify', 'subs'], ['ספוטיפיי', 'subs'], ['apple.com', 'subs'], ['disney', 'subs'], ['google storage', 'subs'], ['youtube', 'subs'],
  ['חברת החשמל', 'electricity'], ['חח"י', 'electricity'], ['ארנונה', 'arnona'], ['עיריית', 'arnona'], ['מי אביבים', 'water'], ['תאגיד מים', 'water'],
  ['סופרגז', 'gas'], ['אמישראגז', 'gas'], ['פזגז', 'gas'],
  ['בזק', 'internet'], ['הוט', 'internet'], ['פרטנר', 'internet'], ['סלקום', 'internet'], ['גולן טלקום', 'internet'], ['פלאפון', 'internet'], ['019', 'internet'],
  ['הראל', 'insurance'], ['מגדל', 'insurance'], ['הפניקס', 'insurance'], ['כלל ביטוח', 'insurance'], ['מנורה', 'insurance'], ['ביטוח', 'insurance'],
  ['איקאה', 'furniture'], ['ikea', 'furniture'], ['ACE', 'home'], ['הום סנטר', 'home'], ['ביתילי', 'home'], ['מחסני חשמל', 'furniture'], ['באג', 'furniture'], ['KSP', 'furniture'], ['ivory', 'furniture'], ['עמינח', 'furniture'],
  ['זארה', 'clothes'], ['zara', 'clothes'], ['H&M', 'clothes'], ['קסטרו', 'clothes'], ['פוקס', 'clothes'], ['טרמינל x', 'clothes'], ['shein', 'clothes'],
  ['מכבי', 'health'], ['כללית', 'health'], ['מאוחדת', 'health'], ['לאומית', 'health'], ['רופא', 'health'],
  ['שכר דירה', 'rent'], ['שכירות', 'rent'], ['ועד בית', 'vaad'], ['משכורת', 'salary'], ['משכ', 'salary'],
  ['הובלות', 'moving'],
].map(([keyword, categoryId], i) => ({ id: 'r' + i, keyword, categoryId, builtin: true }))

export const ONE_TIME_CATEGORIES = ['furniture', 'moving']
