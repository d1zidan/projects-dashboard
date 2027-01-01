import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseHealthImport, filterHealthMetrics, summarizeHealthMetrics } from '../src/health.ts'
const today = '2027-01-01'
const parse = (rows) => parseHealthImport(JSON.stringify(rows), 'data.json', today)
const header = 'date,steps,sleep_hours,resting_hr,avg_hr,stress_score'
test('CSV quoted fields, BOM, CRLF, zero and missing values', () => {
  const [m] = parseHealthImport('\uFEFF'+header+'\r\n"2026-12-31","0",7.5,,,\r\n', 'data.csv', today)
  assert.equal(m.steps, 0)
  assert.equal(m.sleep_hours, 7.5)
  assert.equal(m.avg_hr, null)
})
test('JSON zero and missing values', () => {
  assert.equal(parse([{date: today, steps: 0}])[0].steps, 0)
  assert.equal(parse([{date: today, steps: 0}])[0].sleep_hours, null)
})
test('invalid dates, future dates, negative, fractional steps and empty records', () => {
  for (const row of [{date:'2026-02-30',steps:1},{date:'2027-01-02',steps:1},{date:today,steps:-1},{date:today,steps:1.5},{date:today},{date:today,steps:true},{date:today,sleep_hours:25}]) assert.throws(() => parse([row]))
})
test('malformed CSV and invalid JSON are rejected', () => {
  for (const csv of ['wrong\n1',header+'\n"unclosed',header+'\n2026-12-31,1']) assert.throws(() => parseHealthImport(csv,'data.csv',today))
  assert.throws(() => parseHealthImport('{}','data.json',today))
})
test('averages exclude missing values and preserve zero', () => {
  const rows = parse([{date:today,sleep_hours:8,steps:0},{date:'2026-12-31',sleep_hours:7},{date:'2026-12-30',steps:10}])
  assert.deepEqual(summarizeHealthMetrics(rows),{totalSteps:10,avgSleep:'7.5',avgHR:null,avgStress:null})
  assert.equal(summarizeHealthMetrics([]).totalSteps,null)
})
test('seven local calendar days include both boundaries, exclude future and invalid dates, sort', () => {
  const rows = ['2027-01-01','2026-12-25','2026-12-26','2027-01-02','2026-12-32'].map(date=>({date}))
  assert.deepEqual(filterHealthMetrics(rows,7,new Date(2027,0,1,23,59)).map(m=>m.date),['2026-12-26','2027-01-01'])
})
