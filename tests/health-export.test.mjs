import test from 'node:test'
import assert from 'node:assert/strict'
import { serializeHealthExport, parseHealthImport } from '../src/health.ts'

const rows = [
  { id: 'b', date: '2026-12-31', steps: 0, sleep_hours: null, resting_hr: 60, avg_hr: null, stress_score: 0, source: 'health_connect' },
  { id: 'a', date: '2026-01-01', steps: 100, sleep_hours: 7.5, resting_hr: null, avg_hr: 70, stress_score: null, source: 'manual' },
]
test('JSON retains all records, IDs, sources and nulls without mutating input', () => {
  assert.deepEqual(JSON.parse(serializeHealthExport(rows, 'json')), [rows[1], rows[0]])
  assert.equal(rows[0].id, 'b')
})
test('CSV preserves zero and missing fields and supports existing manual import', () => {
  const csv = serializeHealthExport(rows, 'csv')
  assert.equal(csv, 'date,steps,sleep_hours,resting_hr,avg_hr,stress_score\r\n2026-01-01,100,7.5,,70,\r\n2026-12-31,0,,60,,0\r\n')
  assert.deepEqual(parseHealthImport(csv, 'health.csv', '2027-01-01'), [rows[1], rows[0]].map(({ id: _id, ...row }) => ({ ...row, source: 'manual' })))
})
test('empty exports are valid and unsafe spreadsheet fields are rejected', () => {
  assert.equal(serializeHealthExport([], 'json'), '[]')
  assert.equal(serializeHealthExport([], 'csv'), 'date,steps,sleep_hours,resting_hr,avg_hr,stress_score\r\n')
  assert.throws(() => serializeHealthExport([{ ...rows[0], date: '=1+1' }], 'csv'), /Unsafe CSV/)
})
