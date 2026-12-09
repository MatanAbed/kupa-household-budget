import { useEffect, useState } from 'react'
import { Lock, Delete, Wallet } from 'lucide-react'
import { useStore } from '../lib/store'
import { hashPin } from '../lib/pin'
import { cx } from './ui'

export default function LockScreen({ onUnlock }) {
  const { state } = useStore()
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  const len = state.settings.pinLength || 4

  useEffect(() => {
    if (pin.length !== len) return
    hashPin(pin, state.settings.pinSalt).then((h) => {
      if (h === state.settings.pinHash) onUnlock()
      else { setErr(true); setTimeout(() => { setErr(false); setPin('') }, 550) }
    })
  }, [pin]) // eslint-disable-line

  useEffect(() => {
    const h = (e) => {
      if (/^\d$/.test(e.key)) setPin((p) => (p.length < len ? p + e.key : p))
      else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1))
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [len])

  const press = (d) => setPin((p) => (p.length < len ? p + d : p))
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6">
      <div className="w-full max-w-xs text-center text-white">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 via-teal-500 to-indigo-600 shadow-xl shadow-teal-500/30"><Wallet size={30} /></div>
        <h1 className="text-2xl font-black">{state.settings.householdName || 'הקופה שלנו'}</h1>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-slate-300"><Lock size={14} />הזינו קוד כדי לפתוח</p>
        <div className={cx('my-7 flex justify-center gap-3', err && 'animate-[shake_.4s]')} style={err ? { animation: 'shake .4s' } : {}}>
          {Array.from({ length: len }, (_, i) => <span key={i} className={cx('h-4 w-4 rounded-full border-2 transition', err ? 'border-rose-400 bg-rose-400' : i < pin.length ? 'border-white bg-white scale-110' : 'border-slate-500')} />)}
        </div>
        <div className="grid grid-cols-3 gap-3" dir="ltr">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <Key key={d} onClick={() => press(String(d))}>{d}</Key>)}
          <span />
          <Key onClick={() => press('0')}>0</Key>
          <Key onClick={() => setPin((p) => p.slice(0, -1))} aria-label="מחיקה"><Delete size={22} /></Key>
        </div>
        <p className="mt-6 text-[11px] leading-relaxed text-slate-400">שכחתם את הקוד? אפשר לשחזר מגיבוי JSON, או לנקות את נתוני האתר בדפדפן (זה ימחק את הנתונים).</p>
      </div>
    </div>
  )
}
function Key({ children, ...p }) {
  return <button {...p} className="num flex h-16 items-center justify-center rounded-2xl bg-white/10 text-2xl font-bold backdrop-blur transition hover:bg-white/20 active:scale-95 cursor-pointer">{children}</button>
}
