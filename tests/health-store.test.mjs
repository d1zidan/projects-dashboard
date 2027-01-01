import { test } from 'node:test'
import assert from 'node:assert/strict'

const storage = new Map()
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
} })
const { useStore } = await import('../src/store.ts')
assert.ok(useStore.persist, 'Zustand persistence must be initialized')
const metric = (date, steps = 100) => ({
  date, steps, sleep_hours: null, resting_hr: null,
  avg_hr: null, stress_score: null, source: 'manual',
})
const reset = () => useStore.getState().resetHealthMetrics()
const rows = () => useStore.getState().healthMetrics
const load = values => useStore.getState().importHealthMetrics(values)

test('fresh store has no demo health records', () => {
  assert.deepEqual(rows(), [])
})
test('repeat import is idempotent including duplicates within a file', () => {
  reset()
  const m = metric('2026-12-01')
  assert.deepEqual(load([m, m]), { added: 1, skipped: 1 })
  assert.deepEqual(load([m]), { added: 0, skipped: 1 })
  assert.equal(rows().length, 1)
})
test('mixed old and new records', () => {
  reset()
  const m = metric('2026-12-01')
  load([m])
  assert.deepEqual(load([m, metric('2026-12-02')]), { added: 1, skipped: 1 })
})
test('conflict rolls back entire batch and persisted state', () => {
  reset()
  load([metric('2026-12-01')])
  const before = structuredClone(rows())
  const persisted = storage.get('cc-storage')
  assert.ok(persisted, 'Expected persisted state before conflict')
  assert.throws(() => load([metric('2026-12-02'), metric('2026-12-01', 200)]), /Conflicting/)
  assert.deepEqual(rows(), before)
  assert.equal(storage.get('cc-storage'), persisted)
})
test('conflict within new file rolls back', () => {
  reset()
  assert.throws(() => load([metric('2026-12-01'), metric('2026-12-01', 200)]), /Conflicting/)
  assert.deepEqual(rows(), [])
})
test('migration removes matching legacy demo and preserves manual data', async () => {
  const manual = { ...metric('2026-12-01'), id: 'real' }
  const demo = { id: 'h1', date: '2026-12-01', steps: 8420, sleep_hours: 7.3,
    resting_hr: 62, avg_hr: 71, stress_score: 45, source: 'health_connect' }
  const edited = { ...demo, id: 'h2', steps: 999 }
  storage.set('cc-storage', JSON.stringify({ version: 7, state: { healthMetrics: [demo, manual, edited] } }))
  await useStore.persist.rehydrate()
  assert.deepEqual(rows(), [manual, edited])
  assert.equal(JSON.parse(storage.get('cc-storage')).version, 8)
})

const otherKeys = ['theme', 'projects', 'tasks', 'content', 'automations', 'services', 'events', 'notes', 'chats', 'activeChatId']
const otherState = state => Object.fromEntries(otherKeys.map(key => [key, state[key]]))
test('health import and reset preserve all other persisted modules', async () => {
  useStore.setState({ theme: 'light' })
  const before = structuredClone(otherState(useStore.getState()))
  reset()
  load([metric('2026-12-03')])
  assert.deepEqual(otherState(useStore.getState()), before)
  const saved = storage.get('cc-storage')
  assert.ok(saved)
  assert.deepEqual(otherState(JSON.parse(saved).state), before)
  useStore.setState({ theme: 'dark', projects: [], tasks: [], content: [], automations: [], services: [], events: [], notes: [], chats: [], activeChatId: null, healthMetrics: [] })
  storage.set('cc-storage', saved)
  await useStore.persist.rehydrate()
  assert.deepEqual(otherState(useStore.getState()), before)
  assert.equal(rows().length, 1)
  reset()
  assert.deepEqual(otherState(useStore.getState()), before)
  assert.deepEqual(otherState(JSON.parse(storage.get('cc-storage')).state), before)
})
test('v7 migration preserves existing non-health module data', async () => {
  const before = JSON.parse(JSON.stringify(otherState(useStore.getState())))
  storage.set('cc-storage', JSON.stringify({ version: 7, state: { ...before, healthMetrics: [] } }))
  await useStore.persist.rehydrate()
  assert.deepEqual(JSON.parse(JSON.stringify(otherState(useStore.getState()))), before)
  assert.deepEqual(otherState(JSON.parse(storage.get('cc-storage')).state), before)
  assert.equal(JSON.parse(storage.get('cc-storage')).version, 8)
})
