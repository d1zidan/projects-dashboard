import test from 'node:test'
import assert from 'node:assert/strict'
import { BACKUP_KEYS, createDashboardBackup, serializeDashboardBackup } from '../src/backup.ts'

const fixture = () => ({
  theme: 'dark', projects: [], tasks: [], content: [], automations: [],
  services: [], events: [], notes: [], chats: [{ id: 'chat1', title: 'Test', messages: [] }],
  activeChatId: 'chat1',
  healthMetrics: [{ id: 'h-test', date: '2026-12-31', steps: 0, sleep_hours: null,
    resting_hr: 60, avg_hr: null, stress_score: null, source: 'manual' }],
})
const now = new Date('2027-01-01T00:00:00Z')

test('full backup includes every persisted field and format metadata', () => {
  const state = fixture()
  const backup = JSON.parse(serializeDashboardBackup({ ...state, resetState() {} }, now))
  assert.equal(backup.format, 'projects-dashboard')
  assert.equal(backup.version, 1)
  assert.equal(backup.exportedAt, now.toISOString())
  assert.deepEqual(Object.keys(backup.state).sort(), [...BACKUP_KEYS].sort())
  assert.deepEqual(backup.state, state)
})

test('backup snapshot is independent of subsequent state changes', () => {
  const state = fixture()
  const backup = createDashboardBackup(state, now)
  state.healthMetrics[0].steps = 100
  state.chats[0].title = 'Changed'
  assert.equal(backup.state.healthMetrics[0].steps, 0)
  assert.equal(backup.state.chats[0].title, 'Test')
})
