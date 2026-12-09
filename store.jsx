import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { emptyState, sampleState } from './sample'
import { generateRecurring } from './calc'
import { currentMonth } from './format'

const KEY = 'budget-bayit-v1'
export const storageOk = (() => { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true } catch { return false } })()
const Ctx = createContext(null)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      const base = emptyState()
      return { ...base, ...s, settings: { ...base.settings, ...s.settings }, apartment: { ...base.apartment, ...s.apartment } }
    }
  } catch (e) { console.warn('load failed', e) }
  return sampleState()
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(() => {
    const s = load()
    const gen = generateRecurring(s)
    return gen ? { ...s, ...gen } : s
  })
  const [ui, setUi] = useState({ month: currentMonth(), view: 'month', includeOneTime: false, quickAdd: null, toast: null })
  const saveTimer = useRef()

  useEffect(() => {
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) { console.warn(e) }
    }, 250)
  }, [state])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', !!state.settings.dark)
    document.documentElement.classList.toggle('privacy', !!state.settings.privacy)
  }, [state.settings.dark, state.settings.privacy])

  const update = useCallback((fn) => setState((s) => {
    const next = typeof fn === 'function' ? fn(s) : { ...s, ...fn }
    return next
  }), [])

  const api = useMemo(() => ({
    state, update, ui, setUi,
    setSettings: (patch) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    addTransactions: (list) => update((s) => ({ ...s, transactions: [...list, ...s.transactions] })),
    updateTransaction: (id, patch) => update((s) => ({ ...s, transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
    deleteTransaction: (id) => update((s) => ({ ...s, transactions: s.transactions.filter((t) => t.id !== id) })),
    runRecurring: () => update((s) => { const g = generateRecurring(s); return g ? { ...s, ...g } : s }),
    ask: (msg, okLabel = 'אישור', danger = true) => new Promise((resolve) => setUi((u) => ({ ...u, confirm: { msg, okLabel, danger, resolve } }))),
    deleteTransactions: (ids) => { const set = new Set(ids); update((s) => ({ ...s, transactions: s.transactions.filter((t) => !set.has(t.id)) })) },
    toast: (msg, kind = 'ok') => { setUi((u) => ({ ...u, toast: { msg, kind, id: Date.now() } })) },
    openQuickAdd: (preset = {}) => setUi((u) => ({ ...u, quickAdd: preset })),
    closeQuickAdd: () => setUi((u) => ({ ...u, quickAdd: null })),
    resetEmpty: () => setState(() => { const e = emptyState(); return { ...e, settings: { ...e.settings, dark: state.settings.dark, partners: state.settings.partners } } }),
    loadSample: () => setState(() => ({ ...sampleState(), settings: { ...sampleState().settings, dark: state.settings.dark } })),
    importBackup: (obj) => {
      const base = emptyState()
      setState({ ...base, ...obj, settings: { ...base.settings, ...obj.settings }, apartment: { ...base.apartment, ...obj.apartment } })
    },
  }), [state, ui, update])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

export function useCategories() {
  const { state } = useStore()
  return useMemo(() => {
    const byId = Object.fromEntries(state.categories.map((c) => [c.id, c]))
    const fallback = { id: '?', name: 'ללא קטגוריה', emoji: '❔', color: '#94A3B8', type: 'expense' }
    return { list: state.categories, byId, get: (id) => byId[id] || fallback, expense: state.categories.filter((c) => c.type === 'expense'), income: state.categories.filter((c) => c.type === 'income') }
  }, [state.categories])
}
