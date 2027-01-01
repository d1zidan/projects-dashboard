import { useStore } from '../store'
import { useState, useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts'
import { FileText } from 'lucide-react'
import type { HealthMetric } from '../store'
export default function Health() {
  const metrics = useStore((s) => s.healthMetrics) || []
  const addHealthMetric = useStore((s) => s.addHealthMetric)
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d'>('7d')

  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)

  const handleImport = async (file: File) => {
    setImporting(true)
    setImportError(null)
    try {
      const text = await file.text()
      const rows = parseCSV(text)
      // Add each row as a health metric
      const newMetrics = rows.map((row: string[]) => ({
        id: crypto.randomUUID(),
        date: row[0] || new Date().toISOString().slice(0, 10),
        steps: parseInt(row[1]) || null,
        sleep_hours: parseFloat(row[2]) || null,
        resting_hr: parseInt(row[3]) || null,
        avg_hr: parseInt(row[4]) || null,
        stress_score: parseInt(row[5]) || null,
        source: 'manual' as const,
      }))
      // Store them via the store
      newMetrics.forEach((m) => addHealthMetric(m as Omit<HealthMetric, 'id'>))
    } catch (e) {
      setImportError('Failed to import CSV file')
      console.error(e)
    } finally {
      setImporting(false)
    }
  }

  const parseCSV = (text: string): string[][] => {
    const lines = text.split('\n').filter((l: string) => l.trim())
    if (lines.length === 0) return []
    // Simple CSV parsing - handle quoted fields and basic splitting
    return lines.map((line: string) => {
      const result: string[] = []
      let i = 0
      while (i < line.length) {
        if (line[i] === '"') {
          // Quoted field
          i++ // skip opening quote
          let field = ''
          while (i < line.length && line[i] !== '"') {
            field += line[i]
            i++
          }
          if (i < line.length) i++ // skip closing quote
          result.push(field)
        } else {
          // Unquoted field - split on comma
          let commaIdx = line.indexOf(',', i)
          if (commaIdx === -1) {
            result.push(line.substring(i))
            break
          } else {
            result.push(line.substring(i, commaIdx))
            i = commaIdx + 1
          }
        }
      }
      return result
    })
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
            <FileText className="mr-2" /> Import CSV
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
        <p style={{ margin: '32px 0', color: '#6b7280' }}>Nėra įkeltų sveikatos metrikų. Naudok "Add metric" funkcionalumo, kad įkeltum duomenis iš Samsung Health.</p>
      )}
    </div>
  )
}