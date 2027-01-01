import { useStore } from '../store'
import { useState, useMemo, useEffect, useRef } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts'
import { FileText } from 'lucide-react'
import { localDate, parseHealthImport, filterHealthMetrics, summarizeHealthMetrics } from '../health'
export default function Health() {
  const metrics = useStore((s) => s.healthMetrics)
  const importHealthMetrics = useStore((s) => s.importHealthMetrics)
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d'>('7d')

  const fileInput = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const [importSummary, setImportSummary] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)

  const handleImport = async (file: File) => {
    setImporting(true)
    setImportError(null)
    setImportSummary(null)
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('File exceeds 5 MB')
      const metrics = parseHealthImport(await file.text(), file.name, localDate(new Date()))
      // Validate the entire file before changing the store.
      const { added, skipped } = importHealthMetrics(metrics)
      setImportSummary(`Imported: ${added}; duplicates skipped: ${skipped}`)
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Failed to import file')
    } finally {
      setImporting(false)
    }
  }

  const [calendarDay, setCalendarDay] = useState(() => localDate(new Date()))
  useEffect(() => {
    const refresh = () => setCalendarDay(localDate(new Date()))
    const timer = window.setInterval(refresh, 30_000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])
  const days = { '7d': 7, '30d': 30, '90d': 90 }[selectedPeriod]
  const filtered = useMemo(() => filterHealthMetrics(metrics, days, new Date(calendarDay + 'T12:00:00')), [metrics, days, calendarDay])
  const { totalSteps, avgSleep, avgHR, avgStress } = summarizeHealthMetrics(filtered)

  return (
    <div style={{ padding: 20, maxWidth: 1200, margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 24px', fontSize: 24 }}>Sveikata / Health Dashboard</h1>

      {/* CSV Import */}
      {importSummary && <p role="status">{importSummary}</p>}
      {importError && (
        <p style={{ margin: '8px 0', color: '#ef4444' }}>{importError}</p>
      )}
      <div style={{ margin: '24px 0' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input
            ref={fileInput}
            type="file"
            accept=".csv,.json"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void handleImport(file)
            }}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInput.current?.click()}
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
        </div>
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