import type { HealthMetric } from './store'

export const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function parseHealthImport(raw: string, filename: string, today: string): Omit<HealthMetric, 'id'>[] {
  const text = raw.replace(/^\uFEFF/, '')
      const keys = ['date', 'steps', 'sleep_hours', 'resting_hr', 'avg_hr', 'stress_score'] as const
      let rows: unknown[]
      if (/\.json$/i.test(filename)) {
        const parsed: unknown = JSON.parse(text)
        if (!Array.isArray(parsed)) throw new Error('JSON must contain an array of metric objects')
        rows = parsed
      } else if (/\.csv$/i.test(filename)) {
        const records = parseCSV(text)
        const header = records.shift()?.map((v) => v.trim())
        if (!header || header.length !== keys.length || keys.some((k) => !header.includes(k))) {
          throw new Error('CSV must contain headers: ' + keys.join(', '))
        }
        rows = records.map((row, i) => {
          if (row.length !== header.length) throw new Error('Invalid column count at row ' + (i + 2))
          return Object.fromEntries(header.map((k, j) => [k, row[j]]))
        })
      } else throw new Error('Choose a CSV or JSON file')
      if (!rows.length) throw new Error('No metrics found')
      return rows.map((row, i): Omit<HealthMetric, 'id'> => {
        if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('Invalid record ' + (i + 1))
        const record = row as Record<string, unknown>
        const fail = (field: string): never => { throw new Error('Record ' + (i + 1) + ': invalid ' + field) }
        const date = record.date
        if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Invalid date at record ' + (i + 1))
        const parsed = new Date(date + 'T00:00:00Z')
        if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date || date > today) fail('date')
        const number = (key: string, max: number, integer = false): number | null => {
          const raw = record[key]
          if (raw == null || (typeof raw === 'string' && !raw.trim())) return null
          if (typeof raw !== 'number' && (typeof raw !== 'string' || !/^\d+(?:\.\d+)?$/.test(raw.trim()))) return fail(key)
          const value = Number(raw)
          if (!Number.isFinite(value) || value < 0 || value > max || (integer && !Number.isInteger(value))) return fail(key)
          return value
        }
        const metric = {
          date, steps: number('steps', 1000000, true), sleep_hours: number('sleep_hours', 24),
          resting_hr: number('resting_hr', 300, true), avg_hr: number('avg_hr', 300, true),
          stress_score: number('stress_score', 100), source: 'manual' as const,
        }
        if ([metric.steps, metric.sleep_hours, metric.resting_hr, metric.avg_hr, metric.stress_score].every((value) => value == null)) fail('empty metrics')
        return metric
      })
}

  const parseCSV = (text: string): string[][] => {
    const rows: string[][] = []
    let row: string[] = [], field = '', quoted = false, closed = false
    const pushField = () => { row.push(field); field = ''; closed = false }
    const pushRow = () => { pushField(); if (row.some((v) => v.trim())) rows.push(row); row = [] }
    for (let i = 0; i < text.length; i++) {
      const c = text[i]
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
        else if (c === '"') { quoted = false; closed = true }
        else field += c
      } else if (c === ',') pushField()
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++
        pushRow()
      } else if (c === '"' && !field && !closed) quoted = true
      else if (c === '"' || closed) throw new Error('Malformed CSV quoting')
      else field += c
    }
    if (quoted) throw new Error('Unclosed CSV quote')
    if (field || row.length || closed) pushRow()
    return rows
  }


export function filterHealthMetrics(metrics: HealthMetric[], days: number, now: Date) {
  const today = localDate(now)
  const cutoff = localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1))
  return metrics.filter((m) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date)) return false
    const parsed = new Date(m.date + 'T00:00:00Z')
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === m.date &&
      m.date >= cutoff && m.date <= today
  }).sort((a, b) => a.date.localeCompare(b.date))

}

export function summarizeHealthMetrics(filtered: HealthMetric[]) {
  const validNumbers = (key: 'steps' | 'sleep_hours' | 'avg_hr' | 'stress_score') =>
    filtered.map((m) => m[key]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  const average = (key: 'sleep_hours' | 'avg_hr' | 'stress_score', digits: number) => {
    const values = validNumbers(key)
    return values.length ? (values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(digits) : null
  }
  const steps = validNumbers('steps')
  const totalSteps = steps.length ? steps.reduce((sum, v) => sum + v, 0) : null
  const avgSleep = average('sleep_hours', 1)
  const avgHR = average('avg_hr', 0)
  const avgStress = average('stress_score', 0)

  return { totalSteps, avgSleep, avgHR, avgStress }
}

const EXPORT_FIELDS = ['date', 'steps', 'sleep_hours', 'resting_hr', 'avg_hr', 'stress_score'] as const

export function serializeHealthExport(metrics: readonly HealthMetric[], format: 'csv' | 'json'): string {
  const sorted = [...metrics].sort((a, b) => a.date.localeCompare(b.date))
  if (format === 'json') return JSON.stringify(sorted, null, 2)
  const escape = (value: string | number | null) => {
    const text = value === null ? '' : String(value)
    if (/^[=+@\-\t\r\n]/.test(text)) throw new Error('Unsafe CSV field')
    return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text
  }
  return [EXPORT_FIELDS.join(','), ...sorted.map(row => EXPORT_FIELDS.map(key => escape(row[key])).join(','))].join('\r\n') + '\r\n'
}
