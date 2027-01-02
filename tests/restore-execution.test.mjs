import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareRestore } from '../src/restore-execution.ts'
import { serializeDashboardBackup } from '../src/backup.ts'
const metric = { id:'h1', date:'2026-12-31', steps:0, sleep_hours:null, resting_hr:60, avg_hr:null, stress_score:0, source:'health_connect' }
const fixture = () => ({ theme:'dark', projects:[], tasks:[], content:[], automations:[], services:[], events:[], notes:[], chats:[], activeChatId:null, healthMetrics:[{...metric}] })
function storage(state) {
  let raw = JSON.stringify({state,version:8})
  return { getItem: () => raw, setItem: (_key,value) => { raw=value }, removeItem: () => { raw=null } }
}
const commit = (p,s) => p.commitForReload(s,p.safetyBackup,'RESTORE')
test('full restore stages exact persisted state without mutating live state', () => {
  const s=fixture(), disk=storage(s), target={...s,theme:'light'}
  const p=prepareRestore(serializeDashboardBackup(target),s,disk)
  assert.equal(p.kind,'full')
  assert.deepEqual(commit(p,s),{reloadRequired:true})
  assert.deepEqual(JSON.parse(disk.getItem()).state,target)
  assert.equal(s.theme,'dark')
  assert.throws(()=>commit(p,s),/already/)
})
test('legacy partial restore preserves absent modules and health', () => {
  const s=fixture(), disk=storage(s)
  const p=prepareRestore('{"theme":"light"}',s,disk)
  assert.equal(p.kind,'legacy')
  assert.deepEqual(p.plan.getTarget(),{...s,theme:'light'})
  assert.throws(()=>prepareRestore('{"healthMetrics":[]}',s,disk),/Unsupported/)
})
test('health-only JSON preserves IDs and sources and other modules', () => {
  const s=fixture(), disk=storage(s), rows=[{...metric,id:'new',steps:123}]
  const p=prepareRestore(JSON.stringify(rows),s,disk)
  assert.equal(p.kind,'health')
  assert.deepEqual(p.plan.getTarget(),{...s,healthMetrics:rows})
})
test('confirmation and exact safety backup are required', () => {
  const s=fixture(), disk=storage(s), before=disk.getItem()
  const p=prepareRestore('{"theme":"light"}',s,disk)
  assert.throws(()=>p.commitForReload(s,'wrong','RESTORE'),/confirmation/)
  assert.throws(()=>p.commitForReload(s,p.safetyBackup,'yes'),/confirmation/)
  assert.equal(disk.getItem(),before)
})
test('live edits and persisted edits invalidate preview', () => {
  const s=fixture(), disk=storage(s), p=prepareRestore('{"theme":"light"}',s,disk)
  assert.throws(()=>commit(p,{...s,healthMetrics:[]}),/stale/)
  disk.setItem('cc-storage',JSON.stringify({state:{...s,theme:'light'},version:8}))
  assert.throws(()=>commit(p,s),/stale/)
  assert.throws(()=>prepareRestore('{"theme":"light"}',s,disk),/differs/)
})
test('quota failure leaves previous persisted state intact', () => {
  const s=fixture(), disk=storage(s), before=disk.getItem()
  const p=prepareRestore('{"theme":"light"}',s,disk)
  disk.setItem=()=>{throw new Error('QuotaExceededError')}
  assert.throws(()=>commit(p,s),/QuotaExceeded/)
  assert.equal(disk.getItem(),before)
})
test('write followed by error rolls back original bytes', () => {
  const s=fixture(), disk=storage(s), before=disk.getItem(), write=disk.setItem
  const p=prepareRestore('{"theme":"light"}',s,disk)
  let first=true
  disk.setItem=(key,value)=>{write(key,value);if(first){first=false;throw new Error('write error')}}
  assert.throws(()=>commit(p,s),/write error/)
  assert.equal(disk.getItem(),before)
})
test('identical backup requires no write or reload', () => {
  const s=fixture(), disk=storage(s), p=prepareRestore(serializeDashboardBackup(s),s,disk)
  disk.setItem=()=>{throw new Error('unexpected write')}
  assert.deepEqual(commit(p,s),{reloadRequired:false})
})
