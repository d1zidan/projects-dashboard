import { createDashboardBackup, serializeDashboardBackup, BACKUP_KEYS } from './backup.ts'
import type { BackupState } from './backup.ts'
import { parseDashboardBackup, validateBackupState } from './backup-validation.ts'
import { createRestorePlan } from './restore-plan.ts'

const KEY = 'cc-storage'
const VERSION = 8
const LEGACY_KEYS = BACKUP_KEYS.filter(k => k !== 'activeChatId' && k !== 'healthMetrics')
type StoragePort = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function prepareRestore(raw: string, current: BackupState, storage: StoragePort) {
  if (new TextEncoder().encode(raw).byteLength > 10 * 1024 * 1024) throw new Error('Backup exceeds 10 MB')
  const baseline = createDashboardBackup(current).state
  const parsed = JSON.parse(raw.replace(/^\uFEFF/, ''))
  let target: BackupState
  let kind: 'full' | 'legacy' | 'health'
  if (Array.isArray(parsed)) {
    kind = 'health'
    target = validateBackupState({ ...baseline, healthMetrics: parsed })
  } else if (parsed && typeof parsed === 'object') {
    if ('format' in parsed || 'version' in parsed || 'state' in parsed) {
      kind = 'full'
      target = parseDashboardBackup(raw)
    } else {
      kind = 'legacy'
      const keys = Object.keys(parsed)
      if (!keys.length || keys.some(k => !LEGACY_KEYS.some(allowed => allowed === k))) throw new Error('Unsupported legacy backup fields')
      const merged = { ...baseline, ...parsed }
      if (Array.isArray(merged.chats) && !merged.chats.some((c: unknown) => c && typeof c === 'object' && 'id' in c && c.id === merged.activeChatId)) merged.activeChatId = null
      target = validateBackupState(merged)
    }
  } else throw new Error('Invalid backup')
  const plan = createRestorePlan(baseline, target)
  const original = storage.getItem(KEY)
  // Refuse to overwrite a different persisted state, including another tab's changes.
  if (original !== null) {
    const saved = JSON.parse(original)
    if (saved.version !== VERSION || !plan.isCurrent(saved.state)) throw new Error('Persisted state differs from live state; reload first')
  }
  const safetyBackup = serializeDashboardBackup(baseline)
  const next = JSON.stringify({ state: plan.getTarget(), version: VERSION })
  let committed = false
  return {
    kind, plan, safetyBackup,
    commitForReload(live: BackupState, confirmedSafetyFile: string, confirmation: string) {
      if (committed) throw new Error('Restore already committed')
      if (confirmation !== 'RESTORE' || confirmedSafetyFile !== safetyBackup) throw new Error('Safety backup and explicit confirmation required')
      if (!plan.isCurrent(live) || storage.getItem(KEY) !== original) throw new Error('Restore preview is stale')
      if (!plan.hasChanges) return { reloadRequired: false }
      try {
        storage.setItem(KEY, next)
        if (storage.getItem(KEY) !== next) throw new Error('Restore verification failed')
      } catch (error) {
        if (storage.getItem(KEY) !== original) {
          // Do not overwrite an unexpected concurrent writer.
          if (storage.getItem(KEY) !== next) throw new Error('Storage changed unexpectedly; use safety backup to recover')
          if (original === null) storage.removeItem(KEY)
          else storage.setItem(KEY, original)
          if (storage.getItem(KEY) !== original) throw new Error('Rollback verification failed; use safety backup')
        }
        throw error
      }
      committed = true
      return { reloadRequired: true }
    },
  }
}
