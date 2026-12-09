import { useEffect, useState } from 'react'
import { LayoutDashboard, ChartPie, Receipt, Upload, Target, House, Settings, Eye, EyeOff, Sun, Moon, Plus, Menu, X, Wallet, CircleCheck, TriangleAlert, CalendarRange, FileBarChart, Lock } from 'lucide-react'
import { useStore, storageOk } from './lib/store'
import { cx } from './components/ui'
import QuickAdd from './components/QuickAdd'
import Dashboard from './pages/Dashboard'
import Charts from './pages/Charts'
import Transactions from './pages/Transactions'
import UploadPage from './pages/UploadPage'
import Planning from './pages/Planning'
import Apartment from './pages/Apartment'
import SettingsPage from './pages/Settings'
import Forecast from './pages/Forecast'
import AnnualReport from './pages/AnnualReport'
import LockScreen from './components/LockScreen'

const NAV = [
  { id: 'dashboard', label: 'לוח תוצאות', icon: LayoutDashboard, el: Dashboard },
  { id: 'charts', label: 'גרפים ומגמות', icon: ChartPie, el: Charts },
  { id: 'transactions', label: 'עסקאות', icon: Receipt, el: Transactions },
  { id: 'forecast', label: 'תחזית תזרים', icon: CalendarRange, el: Forecast },
  { id: 'report', label: 'דוח שנתי', icon: FileBarChart, el: AnnualReport },
  { id: 'upload', label: 'העלאת קבצים', icon: Upload, el: UploadPage },
  { id: 'planning', label: 'תקציב ומטרות', icon: Target, el: Planning },
  { id: 'apartment', label: 'הדירה שלנו', icon: House, el: Apartment },
  { id: 'settings', label: 'הגדרות וגיבוי', icon: Settings, el: SettingsPage },
]

function readHash() { const h = location.hash.replace('#', '').split('?')[0]; return NAV.some((n) => n.id === h) ? h : 'dashboard' }

export default function App() {
  const { state, setSettings, openQuickAdd, ui, setUi } = useStore()
  const [page, setPage] = useState(readHash)
  const [more, setMore] = useState(false)
  const [locked, setLocked] = useState(() => !!state.settings.pinHash)
  // נעילה אוטומטית אחרי חוסר פעילות
  useEffect(() => {
    const mins = Number(state.settings.autoLockMin) || 0
    if (!state.settings.pinHash || !mins || locked) return
    let t; const reset = () => { clearTimeout(t); t = setTimeout(() => setLocked(true), mins * 60000) }
    const evs = ['mousemove', 'keydown', 'touchstart', 'scroll']
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true })); reset()
    return () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, reset)) }
  }, [state.settings.pinHash, state.settings.autoLockMin, locked])
  const go = (id, params) => { setPage(id); setMore(false); history.replaceState(null, '', '#' + id); if (params) setUi((u) => ({ ...u, ...params })); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  useEffect(() => { const h = () => setPage(readHash()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h) }, [])
  useEffect(() => {
    const h = (e) => {
      if (e.target.closest('input,textarea,select,[contenteditable]')) return
      if ((e.key === 'n' || e.key === 'מ' || e.key === '+') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); openQuickAdd() }
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [openQuickAdd])
  useEffect(() => { if (ui.toast) { const t = setTimeout(() => setUi((u) => ({ ...u, toast: null })), 3200); return () => clearTimeout(t) } }, [ui.toast, setUi])

  if (locked) return <LockScreen onUnlock={() => setLocked(false)} />
  const Page = NAV.find((n) => n.id === page).el
  const { dark, privacy } = state.settings
  const partners = state.settings.partners.map((p) => p.name).join(' & ')

  return (
    <div className="min-h-screen">
      {/* סרגל צד - מחשב */}
      <aside className="scroll-thin fixed inset-y-0 right-0 z-30 hidden w-64 flex-col overflow-y-auto print:!hidden border-l border-slate-200/70 bg-white/80 px-4 py-6 backdrop-blur-xl lg:flex dark:border-slate-800 dark:bg-slate-950/60">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-indigo-600 text-white shadow-lg shadow-teal-500/30"><Wallet size={22} /></div>
          <div>
            <div className="text-lg font-black tracking-tight text-slate-900 dark:text-white">{state.settings.householdName || 'הקופה שלנו'}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{partners}</div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => go(n.id)}
              className={cx('group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer',
                page === n.id ? 'bg-gradient-to-l from-indigo-600 to-violet-500 text-white shadow-md shadow-indigo-500/25' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70')}>
              <n.icon size={19} className={page === n.id ? '' : 'text-slate-400 group-hover:text-indigo-500'} />{n.label}
            </button>
          ))}
        </nav>
        <button onClick={() => openQuickAdd()} className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-500 py-3 font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-105 active:scale-[.98] cursor-pointer">
          <Plus size={20} /> הוספה מהירה
        </button>
        <p className="mt-3 text-center text-[11px] text-slate-400">קיצור מקלדת: N · הנתונים נשמרים רק במחשב הזה</p>
      </aside>

      <div className="lg:pr-64 print:!pr-0">
        {/* כותרת עליונה */}
        <header className="sticky top-0 z-20 print:hidden border-b border-slate-200/60 bg-[#F8FAFC]/80 backdrop-blur-xl dark:border-slate-800/70 dark:bg-[#0F172A]/80">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-teal-500 to-indigo-600 text-white"><Wallet size={18} /></div>
              <span className="font-black text-slate-900 dark:text-white">{state.settings.householdName || 'הקופה שלנו'}</span>
            </div>
            <h1 className="hidden text-xl font-extrabold text-slate-900 lg:block dark:text-white">{NAV.find((n) => n.id === page).label}</h1>
            <div className="flex items-center gap-1.5">
              {state.settings.pinHash && <IconBtn onClick={() => setLocked(true)} label="נעילה"><Lock size={18} /></IconBtn>}
              <IconBtn onClick={() => setSettings({ privacy: !privacy })} label={privacy ? 'הצגת סכומים' : 'מצב פרטיות'} active={privacy}>{privacy ? <EyeOff size={19} /> : <Eye size={19} />}</IconBtn>
              <IconBtn onClick={() => setSettings({ dark: !dark })} label={dark ? 'מצב יום' : 'מצב לילה'}>
                <span className="relative block h-[19px] w-[19px]">
                  <Sun size={19} className={cx('absolute inset-0 transition-all duration-500', dark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0')} />
                  <Moon size={19} className={cx('absolute inset-0 transition-all duration-500', dark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100')} />
                </span>
              </IconBtn>
              <button onClick={() => openQuickAdd()} className="hidden h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white shadow-sm shadow-indigo-600/30 hover:bg-indigo-500 sm:flex lg:hidden cursor-pointer"><Plus size={18} /> הוספה</button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 pb-32 pt-5 sm:px-6 lg:pb-12">
          {!storageOk && <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">⚠️ הדפדפן חוסם שמירה מקומית בחלון הזה (כנראה תצוגה מקדימה). שינויים לא יישמרו אחרי רענון — שמרו את הקובץ למחשב ופתחו אותו ב-Chrome / Edge / Safari.</div>}
          <Page go={go} />
        </main>
      </div>

      {/* תפריט תחתון - מובייל */}
      <nav className="fixed inset-x-0 bottom-0 z-30 print:hidden border-t border-slate-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden dark:border-slate-800 dark:bg-slate-950/90">
        <div className="relative mx-auto grid max-w-lg grid-cols-5 items-end px-2">
          {[NAV[0], NAV[1]].map((n) => <BottomBtn key={n.id} n={n} active={page === n.id} onClick={() => go(n.id)} />)}
          <div className="flex justify-center">
            <button onClick={() => openQuickAdd()} aria-label="הוספה מהירה" className="-mt-7 flex h-15 w-15 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-indigo-600 text-white shadow-xl shadow-indigo-500/40 ring-4 ring-[#F8FAFC] transition active:scale-90 dark:ring-[#0F172A] cursor-pointer"><Plus size={30} /></button>
          </div>
          <BottomBtn n={NAV[2]} active={page === 'transactions'} onClick={() => go('transactions')} />
          <BottomBtn n={{ label: 'עוד', icon: Menu }} active={['forecast', 'report', 'upload', 'planning', 'apartment', 'settings'].includes(page)} onClick={() => setMore(true)} />
        </div>
      </nav>
      {more && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden" onClick={() => setMore(false)}>
          <div className="pop absolute inset-x-3 bottom-24 rounded-3xl bg-white p-3 shadow-2xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <div className="mb-1 flex justify-end"><button onClick={() => setMore(false)} className="p-1 text-slate-400"><X size={18} /></button></div>
            <div className="grid grid-cols-2 gap-2">
              {NAV.slice(3).map((n) => (
                <button key={n.id} onClick={() => go(n.id)} className={cx('flex items-center gap-2 rounded-2xl p-3 text-sm font-semibold', page === n.id ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-200')}>
                  <n.icon size={18} />{n.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {ui.confirm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="pop w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <p className="text-base font-semibold leading-relaxed text-slate-800 dark:text-white">{ui.confirm.msg}</p>
            <div className="mt-5 flex gap-2">
              <button autoFocus onClick={() => { ui.confirm.resolve(true); setUi((u) => ({ ...u, confirm: null })) }} className={cx('h-11 flex-1 rounded-xl font-bold text-white cursor-pointer', ui.confirm.danger ? 'bg-rose-500 hover:bg-rose-600' : 'bg-indigo-600 hover:bg-indigo-500')}>{ui.confirm.okLabel}</button>
              <button onClick={() => { ui.confirm.resolve(false); setUi((u) => ({ ...u, confirm: null })) }} className="h-11 flex-1 rounded-xl bg-slate-100 font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 cursor-pointer">ביטול</button>
            </div>
          </div>
        </div>
      )}
      {ui.quickAdd && <QuickAdd />}
      {ui.toast && (
        <div key={ui.toast.id} className="pop fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 lg:bottom-8">
          <div className={cx('flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-2xl', ui.toast.kind === 'err' ? 'bg-rose-500' : 'bg-slate-900 dark:bg-slate-700')}>
            {ui.toast.kind === 'err' ? <TriangleAlert size={18} /> : <CircleCheck size={18} className="text-emerald-400" />}{ui.toast.msg}
          </div>
        </div>
      )}
    </div>
  )
}

function IconBtn({ children, onClick, label, active }) {
  return <button onClick={onClick} title={label} aria-label={label} className={cx('flex h-10 w-10 items-center justify-center rounded-xl border transition cursor-pointer', active ? 'border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300' : 'border-slate-200 bg-white text-slate-600 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300')}>{children}</button>
}
function BottomBtn({ n, active, onClick }) {
  return (
    <button onClick={onClick} className={cx('flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold cursor-pointer', active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400')}>
      <n.icon size={21} />{n.label}
    </button>
  )
}
