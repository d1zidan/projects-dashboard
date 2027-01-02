import { useStore } from '../store'
import { useState, useMemo, useEffect, useRef } from 'react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts'
import { Download, FileText, Footprints, Moon, HeartPulse, Activity } from 'lucide-react'
import { localDate, parseHealthImport, filterHealthMetrics, summarizeHealthMetrics, serializeHealthExport } from '../health'
export default function Health() {
  const metrics = useStore((s) => s.healthMetrics)
  const importHealthMetrics = useStore((s) => s.importHealthMetrics)
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d'>('7d')

  const fileInput = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const [importSummary, setImportSummary] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)

  const [exportResult, setExportResult] = useState<{ ok: boolean; message: string } | null>(null)
  const handleExport = (format: 'csv' | 'json') => {
    try {
      const rows = useStore.getState().healthMetrics
      const blob = new Blob([serializeHealthExport(rows, format)], {
        type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json',
      })
      const url = URL.createObjectURL(blob)
      try {
        const a = document.createElement('a')
        a.href = url
        a.download = 'projects-dashboard-health-' + new Date().toISOString().replace(/[:.]/g, '-') + '.' + format
        a.click()
        setExportResult({ ok: true, message: 'Download requested: ' + rows.length + ' records. Keep the file secure.' })
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch {
      setExportResult({ ok: false, message: 'Health export failed.' })
    }
  }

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

  const kpis = [
    { label: 'Steps', value: totalSteps?.toLocaleString() ?? '—', sub: 'Total steps', icon: Footprints, color: '#3b82f6' },
    { label: 'Sleep', value: avgSleep === null ? '—' : avgSleep + ' h', sub: 'Daily average', icon: Moon, color: '#a78bfa' },
    { label: 'Heart rate', value: avgHR === null ? '—' : avgHR + ' bpm', sub: 'Daily average', icon: HeartPulse, color: '#f43f5e' },
    { label: 'Stress', value: avgStress ?? '—', sub: 'Average score', icon: Activity, color: '#10b981' },
  ]
  const charts = [
    { title: 'Daily steps', key: 'steps', unit: '', color: '#3b82f6' },
    { title: 'Sleep duration', key: 'sleep_hours', unit: ' h', color: '#a78bfa' },
    { title: 'Heart rate', key: 'avg_hr', unit: ' bpm', color: '#f43f5e' },
    { title: 'Stress trend', key: 'stress_score', unit: '', color: '#10b981' },
  ]
  const axis = { stroke: 'var(--muted)', fontSize: 11 }
  const tooltip = { background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }
  const cell = { padding: '10px 12px', textAlign: 'right' as const }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20 }}>Sveikata / Health</h1>
          <p style={{ margin: '8px 0 0', color: 'var(--muted)', fontSize: 13 }}>Health metrics — local data.</p>
        </div>
        <input ref={fileInput} type="file" accept=".csv,.json" style={{ display: 'none' }} onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void handleImport(file)
        }} />
        <button className="btn" type="button" disabled={importing} onClick={() => fileInput.current?.click()} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <FileText size={14} /> {importing ? 'Importing...' : 'Import CSV / JSON'}
        </button>
      </div>
      <section className="card" style={{ padding: 16 }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 14 }}>Health Data Export</h2>
        <p style={{ fontSize: 12, color: 'var(--muted)' }}>Export all {metrics.length} records, regardless of the selected period. Files are not encrypted. JSON retains IDs and sources; CSV contains daily metric columns.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(['csv', 'json'] as const).map(format => (
            <button key={format} type="button" className="btn-ghost" onClick={() => handleExport(format)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Download size={14} /> Export {format.toUpperCase()}
            </button>
          ))}
        </div>
        {exportResult && <p role={exportResult.ok ? 'status' : 'alert'} style={{ fontSize: 12, color: exportResult.ok ? 'var(--text)' : '#ef4444' }}>{exportResult.message}</p>}
      </section>
      {importSummary && <p role="status" style={{ margin: 0, fontSize: 13, color: 'var(--text)' }}>{importSummary}</p>}
      {importError && <p role="alert" style={{ margin: 0, fontSize: 13, color: 'var(--text)', borderLeft: '3px solid #ef4444', paddingLeft: 10 }}>{importError}</p>}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 14 }}>Health overview</h2>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['7d', '30d', '90d'] as const).map(period => (
            <button key={period} type="button" className="btn-ghost" aria-pressed={selectedPeriod === period} onClick={() => setSelectedPeriod(period)} style={{ background: selectedPeriod === period ? 'var(--surface2)' : 'transparent', borderColor: selectedPeriod === period ? 'var(--ring)' : 'var(--border)' }}>{period}</button>
          ))}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: 12 }}>
        {kpis.map(k => (
          <div key={k.label} className="card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 34, height: 34, flexShrink: 0, borderRadius: 8, background: k.color + '1a', color: k.color, display: 'grid', placeItems: 'center' }}><k.icon size={16} /></div>
            <div><div style={{ fontSize: 18, fontWeight: 700 }}>{k.value}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{k.label}</div><div style={{ fontSize: 10, color: 'var(--muted)' }}>{k.sub}</div></div>
          </div>
        ))}
      </div>
      {filtered.length > 0 ? <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 12 }}>
          {charts.map(c => (
            <section key={c.key} className="card" style={{ padding: 16, minWidth: 0 }}>
              <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>{c.title}</h3>
              <div style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  {c.key === 'steps' ? (
                    <BarChart data={filtered}>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={d => d.slice(5)} {...axis} />
                      <YAxis {...axis} />
                      <Tooltip contentStyle={tooltip} itemStyle={{ color: 'var(--text)' }} />
                      <Bar dataKey="steps" name="Steps" fill={c.color} radius={[4,4,0,0]} />
                    </BarChart>
                  ) : (
                    <LineChart data={filtered}>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={d => d.slice(5)} {...axis} />
                      <YAxis {...axis} unit={c.unit} domain={c.key === 'stress_score' ? [0, 100] : [0, 'auto']} />
                      <Tooltip contentStyle={tooltip} itemStyle={{ color: 'var(--text)' }} />
                      {c.key === 'avg_hr' && <Legend />}
                      <Line type="linear" dataKey={c.key} name={c.key === 'avg_hr' ? 'Average HR' : c.title} stroke={c.color} strokeWidth={2} connectNulls={false} />
                      {c.key === 'avg_hr' && <Line type="linear" dataKey="resting_hr" name="Resting HR" stroke="#3b82f6" strokeWidth={2} connectNulls={false} />}
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>
            </section>
          ))}
        </div>
        <section className="card" style={{ padding: 16, minWidth: 0 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>Daily records</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, whiteSpace: 'nowrap' }}>
              <thead><tr style={{ background: 'var(--surface2)', color: 'var(--muted)' }}>
                {['Date', 'Steps', 'Sleep (h)', 'Resting HR', 'Avg HR', 'Stress'].map((h,i) => <th key={h} scope="col" style={{ ...cell, textAlign: i === 0 ? 'left' : 'right' }}>{h}</th>)}
              </tr></thead>
              <tbody>{filtered.map(m => <tr key={m.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ ...cell, textAlign: 'left' }}>{m.date}</td>
                <td style={cell}>{m.steps?.toLocaleString() ?? '—'}</td>
                <td style={cell}>{m.sleep_hours?.toFixed(1) ?? '—'}</td>
                <td style={cell}>{m.resting_hr ?? '—'}</td>
                <td style={cell}>{m.avg_hr ?? '—'}</td>
                <td style={cell}>{m.stress_score ?? '—'}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </section>
      </> : <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
        {metrics.length ? 'No health records in this period.' : 'No health records yet. Import a standardized CSV or JSON file.'}
      </div>}
    </div>
  )
}
