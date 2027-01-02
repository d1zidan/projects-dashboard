import { useState } from 'react'
import { useStore } from '../store'
import { serializeDashboardBackup } from '../backup'
import { prepareRestore } from '../restore-execution'
import { Settings as SettingsIcon, Sun, Moon, Download, Trash2, RefreshCw } from 'lucide-react'

export default function Settings() {
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const services = useStore((s) => s.services)
  const updateService = useStore((s) => s.updateService)
  const [preview, setPreview] = useState<ReturnType<typeof prepareRestore> | null>(null)
  const [saved, setSaved] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [loading, setLoading] = useState(false)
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

  const handleFile = async (file: File) => {
    setPreview(null)
    setSaved(false)
    setDownloaded(false)
    setConfirmation('')
    setImportResult(null)
    setLoading(true)
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('Backup exceeds 10 MB')
      const raw = await file.text()
      setPreview(prepareRestore(raw, useStore.getState(), localStorage))
    } catch (error) {
      setImportResult(error instanceof Error ? error.message : 'Backup validation failed')
    } finally { setLoading(false) }
  }

  const downloadSafety = () => {
    if (!preview) return
    setSaved(false)
    setDownloaded(false)
    try {
      const url = URL.createObjectURL(new Blob([preview.safetyBackup], { type: 'application/json' }))
      try {
        const a = document.createElement('a')
        a.href = url
        a.download = 'projects-dashboard-safety-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json'
        a.click()
        setDownloaded(true)
      } finally { setTimeout(() => URL.revokeObjectURL(url), 1000) }
    } catch { setImportResult('Safety backup download failed') }
  }

  const restore = () => {
    if (!preview || !saved || !downloaded || confirmation !== 'RESTORE') return
    try {
      const result = preview.commitForReload(useStore.getState(), preview.safetyBackup, confirmation)
      if (result.reloadRequired) window.location.reload()
      else { setPreview(null); setImportResult('No changes needed.') }
    } catch (error) {
      setPreview(null)
      setImportResult(error instanceof Error ? error.message : 'Restore failed')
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
        </div>
        {exportResult && <p role={exportResult.ok ? 'status' : 'alert'} style={{ fontSize: 12, color: exportResult.ok ? '#22c55e' : '#ef4444' }}>{exportResult.message}</p>}
        <h3 style={{ fontSize: 14 }}>Restore Backup</h3>
        <p style={{ fontSize: 12, color: 'var(--muted)' }}>Close other dashboard tabs before restoring. Full, legacy and Health JSON supported (10 MB maximum).</p>
        <input aria-label="Select backup file" type="file" accept=".json,application/json" disabled={loading} onChange={e => {
          const file = e.currentTarget.files?.[0]
          e.currentTarget.value = ''
          if (file) void handleFile(file)
        }} />
        {loading && <p role="status">Validating backup…</p>}
        {preview && <div style={{ marginTop: 16, display: 'grid', gap: 10 }}>
          <strong>Backup validated — {preview.kind}</strong>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', fontSize: 12, textAlign: 'left' }}>
              <thead><tr>{['Module','Current','Backup','Added','Changed','Removed','Unchanged','Order changed'].map(h => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{preview.plan.modules.map(m => <tr key={m.key}><td>{m.key}</td><td>{m.current}</td><td>{m.backup}</td><td>{m.added}</td><td>{m.changed}</td><td>{m.removed}</td><td>{m.unchanged}</td><td>{m.orderChanged ? 'Yes' : 'No'}</td></tr>)}</tbody>
            </table>
          </div>
          {preview.plan.settings.map(s => <div key={s.key} style={{ fontSize: 12 }}>{s.key}: {String(s.current)} → {String(s.backup)}</div>)}
          <p role="status">{preview.plan.hasChanges ? 'Restore replaces the indicated data. Save the unencrypted safety backup securely before continuing.' : 'No changes detected.'}</p>
          <button className="btn-ghost" onClick={downloadSafety}>Download safety backup</button>
          <label><input type="checkbox" disabled={!downloaded} checked={saved} onChange={e => setSaved(e.target.checked)} /> I have saved my safety backup.</label>
          <label>Type RESTORE to confirm <input className="input" value={confirmation} onChange={e => setConfirmation(e.target.value)} autoComplete="off" /></label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" disabled={!saved || !downloaded || confirmation !== 'RESTORE' || !preview.plan.hasChanges} onClick={restore}>Restore backup</button>
            <button className="btn-ghost" onClick={() => setPreview(null)}>Cancel</button>
          </div>
        </div>}
        {importResult && <p role="status" style={{ fontSize: 12 }}>{importResult}</p>}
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
