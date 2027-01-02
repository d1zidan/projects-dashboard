import test from 'node:test'
import assert from 'node:assert/strict'
import { createRestorePlan } from '../src/restore-plan.ts'

const task = (id, title) => ({ id, title, projectId: 'p', status: 'Todo', priority: 'Low', dueDate: null })
const fixture = () => ({
  theme: 'dark', projects: [], tasks: [task('a','Old'), task('b','Remove'), task('c','Keep')],
  content: [], automations: [], services: [], events: [], notes: [], chats: [], activeChatId: null, healthMetrics: [],
})
test('restore plan counts additions, removals, edits and unchanged rows', () => {
  const before = fixture()
  const after = fixture()
  after.tasks = [task('a','New'), task('c','Keep'), task('d','Add')]
  after.theme = 'light'
  const plan = createRestorePlan(before, after)
  assert.deepEqual(plan.modules.find(m => m.key === 'tasks'), {
    key: 'tasks', current: 3, backup: 3, added: 1, removed: 1, changed: 1, unchanged: 1, orderChanged: true,
  })
  assert.equal(plan.modules.length, 9)
  assert.equal(plan.settings.find(s => s.key === 'theme').changed, true)
  assert.equal(plan.hasChanges, true)
})
test('identical state and reordered object keys do not count as changes', () => {
  const before = fixture()
  const after = fixture()
  after.tasks[0] = Object.fromEntries(Object.entries(after.tasks[0]).reverse())
  const plan = createRestorePlan(before, after)
  assert.equal(plan.hasChanges, false)
  assert.equal(plan.modules.find(m => m.key === 'tasks').unchanged, 3)
})
test('array order changes are visible even when record contents match', () => {
  const before = fixture()
  const after = fixture()
  after.tasks.reverse()
  const plan = createRestorePlan(before, after)
  assert.equal(plan.hasChanges, true)
  assert.equal(plan.modules.find(m => m.key === 'tasks').orderChanged, true)
  assert.equal(plan.modules.find(m => m.key === 'tasks').changed, 0)
})
test('stale preview is rejected when live data changes', () => {
  const before = fixture()
  const plan = createRestorePlan(before, fixture())
  assert.equal(plan.isCurrent(before), true)
  before.tasks[0].title = 'Concurrent edit'
  assert.equal(plan.isCurrent(before), false)
})
test('target and live state remain isolated from preview mutations', () => {
  const before = fixture()
  const after = fixture()
  const plan = createRestorePlan(before, after)
  after.tasks[0].title = 'External edit'
  plan.getTarget().tasks[0].title = 'Preview edit'
  assert.equal(plan.getTarget().tasks[0].title, 'Old')
  assert.equal(before.tasks[0].title, 'Old')
})
test('invalid incoming data and ambiguous current IDs fail closed', () => {
  const before = fixture()
  assert.throws(() => createRestorePlan(before, { ...fixture(), theme: 'unknown' }), /theme/)
  before.tasks.push(before.tasks[0])
  assert.throws(() => createRestorePlan(before, fixture()), /Duplicate IDs/)
})
