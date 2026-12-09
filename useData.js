import { useMemo } from 'react'
import { useStore } from './store'
import { effectiveItems, summarize, monthlySeries, dataMonths, computeStreak } from './calc'
import { addMonths, currentMonth, monthsBetween } from './format'

export function periodMonths(ui) {
  if (ui.view === 'year') { const y = ui.month.slice(0, 4); return monthsBetween(`${y}-01`, `${y}-12`) }
  return [ui.month]
}

export function useData(opts = {}) {
  const { state, ui } = useStore()
  const includeOneTime = opts.includeOneTime ?? ui.includeOneTime
  const spread = state.settings.spreadBimonthly
  return useMemo(() => {
    const items = effectiveItems(state.transactions, { spread, includeOneTime })
    const allItems = includeOneTime ? items : effectiveItems(state.transactions, { spread, includeOneTime: true })
    const months = periodMonths(ui)
    const prevMonths = ui.view === 'year' ? months.map((m) => addMonths(m, -12)) : [addMonths(ui.month, -1)]
    const cur = summarize(items, months)
    const prev = summarize(items, prevMonths)
    const all = dataMonths(state)
    const first = all[0]
    const end = ui.view === 'year' ? `${ui.month.slice(0, 4)}-12` : ui.month
    const last6 = monthsBetween(addMonths(end, -5), end)
    const series6 = monthlySeries(items, last6)
    const seriesYear = monthlySeries(items, periodMonths({ view: 'year', month: ui.month }))
    const lastCompleteOrCur = ui.view === 'year' ? (end > currentMonth() ? currentMonth() : end) : ui.month
    const streak = computeStreak(items, lastCompleteOrCur, first)
    return { items, allItems, months, prevMonths, cur, prev, series6, seriesYear, streak, firstMonth: first, allMonths: all, includeOneTime, spread }
  }, [state.transactions, spread, includeOneTime, ui.month, ui.view])
}
