import { useState } from 'react'
import { useStore } from '../store'
import { serializeDashboardBackup } from '../backup'
import { Settings as SettingsIcon, Sun, Moon, Download, Trash2, RefreshCw } from 'lucide-react'

export default function Settings() {
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const services = useStore((s) => s.services)
  const updateService = useStore((s) => s.updateService)
  const [importText, setImportText] = useState('')
  const [importResult, setImportResult] = useState<string | null>(null)

  const [exportResult, setExportResult] = useState<{ ok: boolean; message: string } | null>(null)

  const handleExport = () => {
    try {
      const now = new Date()
      const blob = new Blob([serializeDashboardBackup(useStore.getState(), now)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'projects-dashboard-backup-' + now.toISOString().replace(/[:.]/g, '-') + '.json'
      try {
        a.click()
        setExportResult({ ok: true, message: 'Backup download requested. Keep the file in a secure location.' })
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch {
      setExportResult({ ok: false, message: 'Backup export failed.' })
    }
  }

  const handleImport = () => {
    try {
      const parsed = JSON.parse(importText)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('bad')
      if ('format' in parsed || 'version' in parsed || 'state' in parsed) {
        setImportResult('Invalid legacy import: versioned backup restore is not available yet.')
        return
      }
      useStore.setState((st) => ({
        ...st,
        projects: Array.isArray(parsed.projects) ? parsed.projects : st.projects,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : st.tasks,
        content: Array.isArray(parsed.content) ? parsed.content : st.content,
        automations: Array.isArray(parsed.automations) ? parsed.automations : st.automations,
        services: Array.isArray(parsed.services) ? parsed.services : st.services,
        events: Array.isArray(parsed.events) ? parsed.events : st.events,
        notes: Array.isArray(parsed.notes) ? parsed.notes : st.notes,
        chats: Array.isArray(parsed.chats) ? parsed.chats : st.chats,
        theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : st.theme,
      }))
      setImportResult('Imported state successfully.')
    } catch {
      setImportResult('Invalid JSON.')
    }
  }

  const handleReset = () => {
    if (window.confirm('Reset demo data? This clears local storage state.')) {
      localStorage.removeItem('cc-storage')
      window.location.reload()
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h1 style={{ margin: 0, fontSize: 20 }}>Settings</h1>

      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <SettingsIcon size={16} /> <span style={{ fontWeight: 600, fontSize: 14 }}>Appearance</span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input type="radio" name="theme" value="dark" checked={theme === 'dark'} onChange={() => setTheme('dark')} /> <Moon size={14} /> Dark
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input type="radio" name="theme" value="light" checked={theme === 'light'} onChange={() => setTheme('light')} /> <Sun size={14} /> Light
          </label>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <RefreshCw size={16} /> <span style={{ fontWeight: 600, fontSize: 14 }}>Local Services</span>
        </div>
        <p style={{ fontSize: 12, color: 'var(--muted)', margin: '0 0 10px' }}>Simulated service status (unless actually reachable). Toggle to flip demo online state.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
          {services.map((s) => (
            <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}>
              <span style={{ color: s.online ? '#22c55e' : '#94a3b8' }}>{s.online ? '●' : '○'}</span>
              <div style={{ flex: 1, fontSize: 13 }}>{s.name}</div>
              <input className="input" style={{ width: 170 }} value={s.url} onChange={(e) => updateService(s.id, { url: e.target.value })} />
              <button className="btn-ghost" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => updateService(s.id, { online: !s.online })}>
                {s.online ? 'Offline' : 'Online'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <Download size={16} /> <span style={{ fontWeight: 600, fontSize: 14 }}>Data &amp; Backups</span>
        </div>
        <p style={{ fontSize: 12, color: 'var(--muted)' }}>Full backup includes all dashboard modules, chats and health data. The JSON file is not encrypted.</p>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          <button className="btn" onClick={handleExport}>Download full backup</button>
          <button className="btn-ghost" onClick={handleImport}>Import legacy JSON</button>
        </div>
        {exportResult && <p role={exportResult.ok ? 'status' : 'alert'} style={{ fontSize: 12, color: exportResult.ok ? '#22c55e' : '#ef4444' }}>{exportResult.message}</p>}
        <p style={{ fontSize: 12, color: 'var(--muted)' }}>Versioned backup restore is coming in a later update. Legacy import can overwrite existing modules.</p>
        <textarea className="input" rows={4} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder="Paste JSON to import…" />
        {importResult && <div style={{ marginTop: 8, fontSize: 12, color: importResult.startsWith('Invalid') ? '#ef4444' : '#22c55e' }}>{importResult}</div>}
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <Trash2 size={16} /> <span style={{ fontWeight: 600, fontSize: 14 }}>Reset Demo Data</span>
        </div>
        <p style={{ fontSize: 12, color: 'var(--muted)', margin: '0 0 10px' }}>Clears localStorage state and reloads the app with seed data.</p>
        <button className="btn" style={{ background: '#ef4444' }} onClick={handleReset}>Reset demo data</button>
      </div>
    </div>
  )
}
