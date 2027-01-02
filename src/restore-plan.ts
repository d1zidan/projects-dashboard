import { createDashboardBackup, BACKUP_KEYS } from './backup.ts'
import type { BackupState } from './backup.ts'
import { validateBackupState } from './backup-validation.ts'

type CollectionKey = Exclude<keyof BackupState, 'theme' | 'activeChatId'>
type Counts = { current: number; backup: number; added: number; removed: number; changed: number; unchanged: number }

// Canonical JSON comparison ignores object key order, not array order.
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
    }
    return v
  })
}

function compareRows(current: readonly { id: string }[], backup: readonly { id: string }[]): Counts {
  const before = new Map(current.map(row => [row.id, row]))
  const after = new Map(backup.map(row => [row.id, row]))
  if (before.size !== current.length || after.size !== backup.length) throw new Error('Duplicate IDs prevent reliable restore preview')
  const result = { current: current.length, backup: backup.length, added: 0, removed: 0, changed: 0, unchanged: 0 }
  for (const [id, row] of after) {
    if (!before.has(id)) result.added++
    else if (canonical(before.get(id)) === canonical(row)) result.unchanged++
    else result.changed++
  }
  for (const id of before.keys()) if (!after.has(id)) result.removed++
  return result
}

export function createRestorePlan(current: BackupState, incoming: unknown) {
  const before = createDashboardBackup(current).state
  const target = validateBackupState(incoming)
  const collections = BACKUP_KEYS.filter((key): key is CollectionKey => key !== 'theme' && key !== 'activeChatId')
  const modules = collections.map(key => ({ key, ...compareRows(before[key], target[key]),
    orderChanged: canonical(before[key].map(r => r.id)) !== canonical(target[key].map(r => r.id)) }))
  const settings = (['theme', 'activeChatId'] as const).map(key => ({
    key, current: before[key], backup: target[key], changed: before[key] !== target[key],
  }))
  const baseline = canonical(before)
  const expectedTarget = canonical(target)
  return {
    modules, settings,
    hasChanges: baseline !== expectedTarget,
    isCurrent: (live: BackupState) => canonical(createDashboardBackup(live).state) === baseline,
    getTarget: () => structuredClone(target),
  }
}
