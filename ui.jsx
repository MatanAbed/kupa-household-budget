import { useEffect, useState } from 'react'
import { X, ChevronRight, ChevronLeft, CalendarDays } from 'lucide-react'
import confetti from 'canvas-confetti'
import { fmt, monthLabel, addMonths, currentMonth, HEB_MONTHS } from '../lib/format'
import { useStore } from '../lib/store'

export const cx = (...a) => a.filter(Boolean).join(' ')

export function celebrate() {
  const colors = ['#10B981', '#14B8A6', '#6366F1', '#A78BFA', '#FB7185', '#F59E0B']
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.65 }, colors, scalar: 0.9, disableForReducedMotion: true })
  setTimeout(() => confetti({ particleCount: 50, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors }), 220)
  setTimeout(() => confetti({ particleCount: 50, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors }), 380)
}

export function Card({ className, children, title, icon: Icon, action, subtitle, style }) {
  return (
    <section style={style} className={cx('fade-up rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] dark:border-slate-800 dark:bg-slate-900/70 dark:shadow-none', className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-[15px] font-bold text-slate-800 dark:text-slate-100">
              {Icon && <Icon size={18} className="text-indigo-500 dark:text-indigo-400 shrink-0" />}{title}
            </h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={title || action ? 'p-5 pt-4' : 'p-5'}>{children}</div>
    </section>
  )
}

export function Money({ value, className, signed, decimals }) {
  const v = Number(value) || 0
  const txt = signed ? `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v), decimals)}` : fmt(v, decimals)
  return <span dir="ltr" className={cx('money num inline-block whitespace-nowrap', className)}>{txt}</span>
}

export function Badge({ children, color = 'slate', className }) {
  const map = {
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    coral: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
    violet: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    sky: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  }
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold', map[color], className)}>{children}</span>
}

export function Button({ variant = 'primary', size = 'md', className, children, ...p }) {
  const v = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-sm shadow-indigo-600/20',
    soft: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25',
    ghost: 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
    outline: 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800',
    danger: 'bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300',
    success: 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-sm shadow-emerald-600/20',
  }[variant]
  const s = { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4 text-sm', lg: 'h-12 px-5 text-base' }[size]
  return <button className={cx('inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition active:scale-[.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer', v, s, className)} {...p}>{children}</button>
}

export const inputCls = 'h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100'

export function Field({ label, children, hint, className }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>}
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  )
}
export const Input = ({ className, ...p }) => <input className={cx(inputCls, className)} {...p} />
export const Select = ({ className, children, ...p }) => <select className={cx(inputCls, 'pe-8', className)} {...p}>{children}</select>

export function Toggle({ checked, onChange, label, className }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className={cx('inline-flex items-center gap-2 text-sm cursor-pointer', className)} role="switch" aria-checked={checked}>
      <span className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'right-[22px]' : 'right-0.5')} />
      </span>
      {label && <span className="text-slate-700 dark:text-slate-200">{label}</span>}
    </button>
  )
}

export function Segmented({ options, value, onChange, className, size = 'md' }) {
  return (
    <div className={cx('inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800', className)}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={cx('rounded-lg font-semibold transition cursor-pointer whitespace-nowrap', size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm',
            value === o.value ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Progress({ value, max, color = '#6366F1', height = 8, className, over }) {
  const p = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className={cx('w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800', className)} style={{ height }}>
      <div className="bar-grow h-full rounded-full" style={{ width: `${p}%`, background: over ? 'linear-gradient(90deg,#FB7185,#F43F5E)' : `linear-gradient(90deg, ${color}CC, ${color})` }} />
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide, footer }) {
  useEffect(() => {
    if (!open) return
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cx('pop flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800', wide ? 'sm:max-w-4xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer" aria-label="סגירה"><X size={20} /></button>
        </div>
        <div className="scroll-thin overflow-y-auto p-5">{children}</div>
        {footer && <div className="border-t border-slate-100 px-5 py-3 dark:border-slate-800">{footer}</div>}
      </div>
    </div>
  )
}

export function Ring({ value, target, size = 150, stroke = 14, children, color }) {
  const [anim, setAnim] = useState(0)
  useEffect(() => { const t = setTimeout(() => setAnim(value), 60); return () => clearTimeout(t) }, [value])
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const clamp = Math.max(0, Math.min(100, anim))
  const tgt = Math.max(0, Math.min(100, target || 0))
  const tAngle = (tgt / 100) * 2 * Math.PI - Math.PI / 2
  const col = color || (value >= target ? '#10B981' : value >= 0 ? '#F59E0B' : '#FB7185')
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-scale-x-100">
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={col} stopOpacity="0.75" /><stop offset="100%" stopColor={col} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-slate-100 dark:text-slate-800" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#ringGrad)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - clamp / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1)' }} />
        {target > 0 && <circle cx={size / 2 + r * Math.cos(tAngle)} cy={size / 2 + r * Math.sin(tAngle)} r={stroke / 2.6} fill="white" stroke="#0f172a" strokeWidth="2" />}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

export function ChartTooltip({ active, payload, label, labelFormatter, valueFormatter = fmt, hideZero }) {
  if (!active || !payload?.length) return null
  const rows = payload.filter((p) => !(hideZero && !p.value))
  return (
    <div dir="rtl" className="min-w-[160px] rounded-xl border border-slate-200 bg-white/95 px-3 py-2.5 text-sm shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      {label != null && <div className="mb-1.5 font-bold text-slate-800 dark:text-white">{labelFormatter ? labelFormatter(label) : label}</div>}
      {rows.map((p) => (
        <div key={p.dataKey + p.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.payload?.fill && p.dataKey === 'value' ? p.payload.fill : (p.color || p.fill) }} />{p.name}
          </span>
          <span className="num font-semibold text-slate-900 dark:text-white" dir="ltr">{valueFormatter(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

export function MonthPicker({ allowYear = true }) {
  const { ui, setUi } = useStore()
  const [y, m] = ui.month.split('-').map(Number)
  const years = []
  for (let yy = Number(currentMonth().slice(0, 4)) + 1; yy >= 2020; yy--) years.push(yy)
  const shift = (d) => setUi((u) => ({ ...u, month: u.view === 'year' ? `${Number(u.month.slice(0, 4)) + d}-${u.month.slice(5)}` : addMonths(u.month, d) }))
  return (
    <div className="flex flex-wrap items-center gap-2">
      {allowYear && <Segmented size="sm" value={ui.view} onChange={(v) => setUi((u) => ({ ...u, view: v }))} options={[{ value: 'month', label: 'חודשי' }, { value: 'year', label: 'שנתי' }]} />}
      <div className="flex items-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <button onClick={() => shift(-1)} className="p-2 text-slate-500 hover:text-indigo-600 cursor-pointer" aria-label="הקודם"><ChevronRight size={18} /></button>
        <div className="flex items-center gap-1 px-1">
          <CalendarDays size={15} className="text-indigo-500" />
          {ui.view === 'month' && (
            <select aria-label="חודש" value={m} onChange={(e) => setUi((u) => ({ ...u, month: `${y}-${String(e.target.value).padStart(2, '0')}` }))} className="cursor-pointer bg-transparent py-1 text-sm font-bold outline-none dark:text-white">
              {HEB_MONTHS.map((n, i) => <option key={i} value={i + 1} className="dark:bg-slate-900">{n}</option>)}
            </select>
          )}
          <select aria-label="שנה" value={y} onChange={(e) => setUi((u) => ({ ...u, month: `${e.target.value}-${String(m).padStart(2, '0')}` }))} className="cursor-pointer bg-transparent py-1 text-sm font-bold outline-none dark:text-white">
            {years.map((yy) => <option key={yy} value={yy} className="dark:bg-slate-900">{yy}</option>)}
          </select>
        </div>
        <button onClick={() => shift(1)} className="p-2 text-slate-500 hover:text-indigo-600 cursor-pointer" aria-label="הבא"><ChevronLeft size={18} /></button>
      </div>
      {ui.month !== currentMonth() && <button onClick={() => setUi((u) => ({ ...u, month: currentMonth() }))} className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer">להיום</button>}
    </div>
  )
}

export function periodLabel(ui) { return ui.view === 'year' ? `שנת ${ui.month.slice(0, 4)}` : monthLabel(ui.month) }

export function Empty({ emoji = '🪴', title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <div className="text-4xl">{emoji}</div>
      <div className="font-bold text-slate-700 dark:text-slate-200">{title}</div>
      {text && <div className="max-w-sm text-sm text-slate-500 dark:text-slate-400">{text}</div>}
      {action}
    </div>
  )
}

export function CatChip({ cat, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold', className)} style={{ background: cat.color + '1F', color: cat.color }}>
      <span>{cat.emoji}</span><span className="text-slate-700 dark:text-slate-200">{cat.name}</span>
    </span>
  )
}

export function CatIcon({ cat, size = 36 }) {
  return <span className="inline-flex shrink-0 items-center justify-center rounded-xl" style={{ width: size, height: size, background: cat.color + '22', fontSize: size * 0.48 }}>{cat.emoji}</span>
}
