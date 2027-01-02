import { BACKUP_FORMAT, BACKUP_VERSION, BACKUP_KEYS } from './backup.ts'
import type { BackupState } from './backup.ts'

type Obj = Record<string, unknown>
type Rule = (v: unknown) => boolean
const str: Rule = v => typeof v === 'string'
const bool: Rule = v => typeof v === 'boolean'
const num = (min: number, max: number, integer = false): Rule => v =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max && (!integer || Number.isInteger(v))
const one = (...values: string[]): Rule => v => typeof v === 'string' && values.includes(v)
const nullable = (rule: Rule): Rule => v => v === null || rule(v)
const optional = (rule: Rule): Rule => v => v === undefined || rule(v)
const array = (rule: Rule): Rule => v => Array.isArray(v) && v.every(rule)
const obj = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v)
const safeUrl: Rule = v => {
  if (v === '') return true
  if (typeof v !== 'string' || Array.from(v).some(c => c.charCodeAt(0) <= 32 || c.charCodeAt(0) === 127)) return false
  try {
    const url = new URL(v)
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password
  } catch { return false }
}
const shape = (rules: Record<string, Rule>): Rule => v => obj(v) &&
  Object.keys(v).every(k => Object.hasOwn(rules, k)) &&
  Object.entries(rules).every(([k, rule]) => rule(v[k]))
const id: Rule = v => typeof v === 'string' && v.trim().length > 0
const date: Rule = v => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(v + 'T00:00:00Z')
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v
}
const service = one('n8n', 'OpenShorts MCP', 'FreeLLMAPI', 'ECC')
const contentStatus = one('Idea', 'Scripting', 'Assets/AI Gen', 'Editing', 'Ready to Copy', 'Published')
const rules: Record<keyof BackupState, Rule> = {
  theme: one('light', 'dark'),
  projects: array(shape({ id, name: str, category: str, accent: str, status: one('Active', 'Rendering', 'Reviewing', 'Paused'), progress: num(0,100), goal: str, notes: str, driveUrl: optional(safeUrl), vercelUrl: optional(safeUrl) })),
  tasks: array(shape({ id, title: str, projectId: id, status: one('Todo', 'In Progress', 'In Review', 'Completed'), priority: one('High', 'Medium', 'Low'), dueDate: nullable(date) })),
  content: array(shape({ id, brand: str, title: str, status: contentStatus, body: str, hashtags: array(str), blocks: array(shape({ type: one('IG Post', 'IG Reels', 'TikTok'), title: str, body: str, hashtags: array(str) })) })),
  automations: array(shape({ id, name: str, service, trigger: str, enabled: bool, lastRun: nullable(str), logs: array(str) })),
  services: array(shape({ id: service, name: str, url: v => v === 'local' || safeUrl(v), online: bool, lastHealthCheck: optional(str) })),
  events: array(shape({ id, projectId: id, title: str, date, time: str, type: one('Upload', 'Trading Review', 'Batch Edit', 'Publish', 'Review') })),
  notes: array(shape({ id, title: str, category: one('Prompts', 'Brand Rules', 'SOPs', 'Trading Notes'), content: str, tags: array(str), pinned: bool, projectId: optional(str) })),
  chats: array(shape({ id, title: str, messages: array(shape({ id, role: one('user', 'assistant'), content: str, ts: str })) })),
  activeChatId: nullable(id),
  healthMetrics: array(shape({ id, date, steps: nullable(num(0,1000000,true)), sleep_hours: nullable(num(0,24)), resting_hr: nullable(num(0,300,true)), avg_hr: nullable(num(0,300,true)), stress_score: nullable(num(0,100)), source: one('health_connect','manual','export') })),
}

export function validateBackupState(value: unknown): BackupState {
  if (!obj(value) || Object.keys(value).some(k => !Object.hasOwn(rules,k))) throw new Error('Invalid backup state')
  for (const key of BACKUP_KEYS) {
    if (!Object.hasOwn(value,key) || !rules[key](value[key])) throw new Error('Invalid backup field: ' + key)
    const rows = value[key]
    if (Array.isArray(rows)) {
      const ids = rows.map(row => row.id)
      if (new Set(ids).size !== ids.length) throw new Error('Duplicate IDs: ' + key)
    }
  }
  const state = value as unknown as BackupState
  if (state.activeChatId !== null && !state.chats.some(c => c.id === state.activeChatId)) throw new Error('Invalid active chat reference')
  if (new Set(state.healthMetrics.map(m => m.date)).size !== state.healthMetrics.length) throw new Error('Duplicate health dates')
  for (const chat of state.chats) {
    if (new Set(chat.messages.map(m => m.id)).size !== chat.messages.length) throw new Error('Duplicate message IDs')
  }
  return structuredClone(state)
}

export function parseDashboardBackup(raw: string): BackupState {
  if (new TextEncoder().encode(raw).byteLength > 10 * 1024 * 1024) throw new Error('Backup exceeds 10 MB')
  const parsed: unknown = JSON.parse(raw.replace(/^\uFEFF/, ''))
  if (!obj(parsed) || parsed.format !== BACKUP_FORMAT || parsed.version !== BACKUP_VERSION ||
      Object.keys(parsed).some(k => !['format','version','exportedAt','state'].includes(k)) ||
      typeof parsed.exportedAt !== 'string' || !Number.isFinite(Date.parse(parsed.exportedAt))) {
    throw new Error('Unsupported or invalid dashboard backup')
  }
  return validateBackupState(parsed.state)
}
