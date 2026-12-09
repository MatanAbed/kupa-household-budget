import { addMonths, monthKey } from './format'

export function checklistStatus(state, month) {
  const inMonth = state.transactions.filter((t) => monthKey(t.date) === month)
  const prevMonth = addMonths(month, -1)
  const inPrev = state.transactions.filter((t) => monthKey(t.date) === prevMonth)
  const manual = state.checklist[month] || {}
  return state.checklistTasks.map((task) => {
    let auto = false; let notNeeded = false; let detail = ''
    if (task.kind === 'payslips') {
      const have = state.settings.partners.filter((p) => inMonth.some((t) => t.type === 'income' && t.categoryId === 'salary' && t.partnerId === p.id))
      auto = have.length === state.settings.partners.length
      detail = `${have.length}/${state.settings.partners.length} תלושים`
    } else if (task.kind === 'imports') {
      auto = inMonth.some((t) => t.source === 'import')
    } else if (task.kind === 'category') {
      const tx = inMonth.filter((t) => t.categoryId === task.categoryId || t.splits?.some((s) => s.categoryId === task.categoryId))
      auto = tx.length > 0
      if (!auto && task.bimonthly && inPrev.some((t) => t.categoryId === task.categoryId)) notNeeded = true
      if (auto) detail = tx.reduce((s, t) => s + t.amount, 0)
    }
    const done = manual[task.id] ?? (auto || notNeeded)
    return { ...task, auto, notNeeded, done, manual: manual[task.id] !== undefined, detail }
  })
}
