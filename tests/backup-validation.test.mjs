import test from 'node:test'
import assert from 'node:assert/strict'
import { serializeDashboardBackup } from '../src/backup.ts'
import { parseDashboardBackup, validateBackupState } from '../src/backup-validation.ts'

const storage = new Map()
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
}})
const { useStore } = await import('../src/store.ts')
const fresh = () => JSON.parse(serializeDashboardBackup(useStore.getState()))
const metric = { id: 'h-test', date: '2026-12-31', steps: 0, sleep_hours: null, resting_hr: 60, avg_hr: null, stress_score: 0, source: 'health_connect' }

test('current store seed backup validates and preserves every module', () => {
  const backup = fresh()
  assert.deepEqual(parseDashboardBackup(JSON.stringify(backup)), backup.state)
})
test('valid health records retain identity and returned state is detached', () => {
  const { state } = fresh()
  state.healthMetrics = [metric]
  const validated = validateBackupState(state)
  assert.deepEqual(validated, state)
  validated.healthMetrics[0].steps = 42
  assert.equal(state.healthMetrics[0].steps, 0)
})
test('unsupported versions, malformed JSON and oversized inputs are rejected', () => {
  assert.throws(() => parseDashboardBackup('{'))
  assert.throws(() => parseDashboardBackup(JSON.stringify({ ...fresh(), version: 2 })), /Unsupported/)
  assert.throws(() => parseDashboardBackup(' '.repeat(10 * 1024 * 1024 + 1)), /exceeds/)
})
test('missing fields, unknown fields and nested prototype keys are rejected', () => {
  const { state } = fresh()
  delete state.healthMetrics
  assert.throws(() => validateBackupState(state), /healthMetrics/)
  assert.throws(() => validateBackupState({ ...fresh().state, resetState: true }), /Invalid/)
  const poisoned = fresh()
  Object.defineProperty(poisoned.state.projects[0], '__proto__', { enumerable: true, value: { polluted: true } })
  assert.throws(() => parseDashboardBackup(JSON.stringify(poisoned)), /projects/)
})
test('invalid nested records and executable URLs are rejected', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,test', 'https://user:pass@example.com', 'java\nscript:alert(1)']) {
    const { state } = fresh()
    state.projects[0].driveUrl = url
    assert.throws(() => validateBackupState(state), /projects/)
  }
  const { state } = fresh()
  state.content[0].blocks[0].hashtags = [42]
  assert.throws(() => validateBackupState(state), /content/)
})
test('duplicate IDs, dangling active chat and duplicate health dates are rejected', () => {
  const { state } = fresh()
  state.projects.push(state.projects[0])
  assert.throws(() => validateBackupState(state), /Duplicate IDs/)
  const other = fresh().state
  other.activeChatId = 'missing'
  assert.throws(() => validateBackupState(other), /active chat/)
  other.activeChatId = null
  other.healthMetrics = [metric, { ...metric, id: 'another' }]
  assert.throws(() => validateBackupState(other), /Duplicate health dates/)
})
test('invalid health values and impossible dates do not mutate live store', () => {
  const before = serializeDashboardBackup(useStore.getState(), new Date(0))
  for (const patch of [{ steps: -1 }, { steps: 1.5 }, { sleep_hours: 25 }, { date: '2026-02-30' }, { source: 'unknown' }]) {
    const { state } = fresh()
    state.healthMetrics = [{ ...metric, ...patch }]
    assert.throws(() => validateBackupState(state), /healthMetrics/)
  }
  assert.equal(serializeDashboardBackup(useStore.getState(), new Date(0)), before)
})
