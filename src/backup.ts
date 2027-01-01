import type { AppState } from './store'

export const BACKUP_FORMAT = 'projects-dashboard'
export const BACKUP_VERSION = 1

export const BACKUP_KEYS = [
  'theme', 'projects', 'tasks', 'content', 'automations',
  'services', 'events', 'notes', 'chats', 'activeChatId', 'healthMetrics',
] as const satisfies readonly (keyof AppState)[]

export type BackupState = Pick<AppState, typeof BACKUP_KEYS[number]>

export interface DashboardBackup {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  exportedAt: string
  state: BackupState
}

export function createDashboardBackup(state: BackupState, now = new Date()): DashboardBackup {
  const snapshot: BackupState = {
    theme: state.theme,
    projects: state.projects,
    tasks: state.tasks,
    content: state.content,
    automations: state.automations,
    services: state.services,
    events: state.events,
    notes: state.notes,
    chats: state.chats,
    activeChatId: state.activeChatId,
    healthMetrics: state.healthMetrics,
  }
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    state: structuredClone(snapshot),
  }
}

export function serializeDashboardBackup(state: BackupState, now = new Date()): string {
  return JSON.stringify(createDashboardBackup(state, now), null, 2)
}
