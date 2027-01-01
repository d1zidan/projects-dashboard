import { useStore } from '../store'
import { useState, useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts'
import { FileText } from 'lucide-react'
import type { HealthMetric } from '../store'
export default function Health() {
  const metrics = useStore((s) => s.healthMetrics) || []
  const importHealthMetrics = useStore((s) => s.importHealthMetrics)
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d'>('7d')

  const [importing, setImporting] = useState(false)
  const [importSummary, setImportSummary] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)

  const handleImport = async (file: File) => {
    setImporting(true)
    setImportError(null)
    setImportSummary(null)
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('File exceeds 5 MB')
      const text = (await file.text()).replace(/^\uFEFF/, '')
      const keys = ['date', 'steps', 'sleep_hours', 'resting_hr', 'avg_hr', 'stress_score'] as const
      let rows: unknown[]
      if (/\.json$/i.test(file.name)) {
        const parsed: unknown = JSON.parse(text)
        if (!Array.isArray(parsed)) throw new Error('JSON must contain an array of metric objects')
        rows = parsed
      } else if (/\.csv$/i.test(file.name)) {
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
      const metrics = rows.map((row, i): Omit<HealthMetric, 'id'> => {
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
      // Validate the entire file before changing the store.
      const { added, skipped } = importHealthMetrics(metrics)
      setImportSummary(`Imported: ${added}; duplicates skipped: ${skipped}`)
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Failed to import file')
    } finally {
      setImporting(false)
    }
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

  // Use local calendar days, including today, and exclude future dates.
  const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const now = new Date()
  const today = localDate(now)
  const days = { '7d': 7, '30d': 30, '90d': 90 }[selectedPeriod]
  const firstDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1)
  const cutoff = localDate(firstDay)
  const filtered = useMemo(() => metrics.filter((m) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date)) return false
    const parsed = new Date(m.date + 'T00:00:00Z')
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === m.date &&
      m.date >= cutoff && m.date <= today
  }).sort((a, b) => a.date.localeCompare(b.date)), [metrics, cutoff, today])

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

  return (
    <div style={{ padding: 20, maxWidth: 1200, margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 24px', fontSize: 24 }}>Sveikata / Health Dashboard</h1>

      {/* CSV Import */}
      {importSummary && <p role="status">{importSummary}</p>}
      {importError && (
        <p style={{ margin: '8px 0', color: '#ef4444' }}>{importError}</p>
      )}
      <div style={{ margin: '24px 0' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input
            type="file"
            accept=".csv,.json"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                handleImport(e.target.files[0])
              }
            }}
            style={{ display: 'none' }}
          />
          <button
            style={{
              padding: '8px 16px',
              background: '#10b981',
              color: '#fff',
              borderRadius: 6,
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
            }}
          >
            <FileText className="mr-2" /> Import CSV / JSON
          </button>
        </label>
        {importing && (
          <span style={{ marginLeft: 16, fontSize: 12, color: '#67e8f9' }}>Importing...</span>
        )}
      </div>

      {/* Period selector */}
      <div style={{ margin: '24px 0', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button
          onClick={() => setSelectedPeriod('7d')}
          style={{
            padding: '8px 16px',
            background: selectedPeriod === '7d' ? '#3b82f6' : 'transparent',
            color: selectedPeriod === '7d' ? '#fff' : '#3f3f3f',
            borderRadius: 6,
            border: 'none',
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          7 days
        </button>
        <button
          onClick={() => setSelectedPeriod('30d')}
          style={{
            padding: '8px 16px',
            background: selectedPeriod === '30d' ? '#3b82f6' : 'transparent',
            color: selectedPeriod === '30d' ? '#fff' : '#3f3f3f',
            borderRadius: 6,
            border: 'none',
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          30 days
        </button>
        <button
          onClick={() => setSelectedPeriod('90d')}
          style={{
            padding: '8px 16px',
            background: selectedPeriod === '90d' ? '#3b82f6' : 'transparent',
            color: selectedPeriod === '90d' ? '#fff' : '#3f3f3f',
            borderRadius: 6,
            border: 'none',
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          90 days
        </button>
      </div>

      {/* KPI Cards - responsive grid */}
      <div style={{ margin: '24px 0' }}>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', background: '#f3f4f6' }}>
          <div style={{ borderRadius: 12, padding: 20, border: '1px solid #e5e7eb', background: '#fff' }}>
            <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 8 }}>Sleep (hours)</div>
            <div style={{ fontSize: 28, fontWeight: 600 }}>{avgSleep === null ? '—' : avgSleep + 'h'}</div>
          </div>
          <div style={{ borderRadius: 12, padding: 20, border: '1px solid #e5e7eb', background: '#fff' }}>
            <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 8 }}>Steps</div>
            <div style={{ fontSize: 28, fontWeight: 600 }}>{totalSteps?.toLocaleString() ?? '—'}</div>
          </div>
          <div style={{ borderRadius: 12, padding: 20, border: '1px solid #e5e7eb', background: '#fff' }}>
            <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 8 }}>HR (bpm)</div>
            <div style={{ fontSize: 28, fontWeight: 600 }}>{avgHR ?? '—'}</div>
          </div>
          <div style={{ borderRadius: 12, padding: 20, border: '1px solid #e5e7eb', background: '#fff' }}>
            <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 8 }}>Stress</div>
            <div style={{ fontSize: 28, fontWeight: 600 }}>{avgStress ?? '—'}</div>
          </div>
        </div>
      </div>

      {/* Recharts BarChart */}
      {filtered.length > 0 && (
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={filtered} margin={{ top: 20, right: 30, left: 0, bottom: 30 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              stroke={ '#888' }
              strokeWidth={1}
              label={{ value: 'Date', fontSize: 12 }} />
            <YAxis
              label={{ value: 'Count / Value', fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="steps" name="Steps" fill="#3b82f6" />
            <Bar dataKey="stress_score" name="Stress" fill="#ef4444" />
          </BarChart>
        </ResponsiveContainer>
      )}

      {/* Detailed metrics table */}
      {filtered.length > 0 && (
        <div style={{ margin: '32px 0', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#f3f4f6', color: '#374151' }}>
                <th style={{ padding: 12, textAlign: 'left' }}>Date</th>
                <th style={{ padding: 12, textAlign: 'left' }}>Steps</th>
                <th style={{ padding: 12, textAlign: 'left' }}>Sleep (h)</th>
                <th style={{ padding: 12, textAlign: 'left' }}>Resting HR</th>
                <th style={{ padding: 12, textAlign: 'left' }}>Avg HR</th>
                <th style={{ padding: 12, textAlign: 'left' }}>Stress</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: 12, fontFamily: 'monospace' }}>{m.date}</td>
                  <td style={{ padding: 12, textAlign: 'right' }}>{m.steps?.toLocaleString() ?? '—'}</td>
                  <td style={{ padding: 12, textAlign: 'right' }}>{m.sleep_hours?.toFixed(1) ?? '—'}</td>
                  <td style={{ padding: 12, textAlign: 'right' }}>{m.resting_hr ?? '—'}</td>
                  <td style={{ padding: 12, textAlign: 'right' }}>{m.avg_hr ?? '—'}</td>
                  <td style={{ padding: 12, textAlign: 'right' }}>{m.stress_score ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length === 0 && (
        <p style={{ margin: '32px 0', color: '#6b7280' }}>Nėra įkeltų sveikatos metrikų. Importuok standartizuotą CSV arba JSON failą.</p>
      )}
    </div>
  )
}