import { useState } from 'react'
import { useStore } from '../store'
import { Zap, Play, Trash2, Plus, X, CheckCircle2, XCircle } from 'lucide-react'

export default function Automations() {
  const automations = useStore((s) => s.automations)
  const services = useStore((s) => s.services)
  const addAutomation = useStore((s) => s.addAutomation)
  const updateAutomation = useStore((s) => s.updateAutomation)
  const deleteAutomation = useStore((s) => s.deleteAutomation)
  const runAutomation = useStore((s) => s.runAutomation)
  const updateService = useStore((s) => s.updateService)
  const [show, setShow] = useState(false)
  const [name, setName] = useState('')
  const [svc, setSvc] = useState<Automation['service']>('n8n')
  const [trigger, setTrigger] = useState('')
  const [running, setRunning] = useState<string | null>(null)
  type Automation = ReturnType<typeof useStore.getState>['automations'][number]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Automations & Services</h1>
        <button className="btn" onClick={() => setShow(true)}><Plus size={14} /> New Automation</button>
      </div>

      <div className="card" style={{ padding: 12 }}>
        <h3 style={{ margin: '0 0 8px', fontSize: 14 }}>Local Services</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
          {services.map((s) => (
            <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}>
              <span style={{ color: s.online ? '#22c55e' : '#94a3b8' }}>{s.online ? <CheckCircle2 size={14} /> : <XCircle size={14} />}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{s.name}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.url}</div>
              </div>
              <input className="input" style={{ width: 180 }} value={s.url} onChange={(e) => updateService(s.id, { url: e.target.value })} />
              <button className="btn-ghost" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => updateService(s.id, { online: !s.online })}>
                {s.online ? 'Mark offline' : 'Mark online'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {automations.map((a) => (
          <div key={a.id} className="card" style={{ padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Zap size={14} />
                <span style={{ fontWeight: 600, fontSize: 13 }}>{a.name}</span>
                <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: '#1e2642', color: 'var(--muted)' }}>{a.service}</span>
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>{a.trigger}</span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                  <input type="checkbox" checked={a.enabled} onChange={() => updateAutomation(a.id, { enabled: !a.enabled })} /> Enabled
                </label>
                <button className="btn" style={{ fontSize: 11, padding: '4px 8px' }} disabled={running === a.id} onClick={() => { setRunning(a.id); setTimeout(() => { runAutomation(a.id); setRunning(null) }, 600) }}>
                  <Play size={12} /> {running === a.id ? 'Running…' : 'Run'}
                </button>
                <button className="btn-ghost" style={{ padding: 4 }} onClick={() => deleteAutomation(a.id)}><Trash2 size={12} /></button>
              </div>
            </div>
            {a.lastRun && <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>Last run: {new Date(a.lastRun).toLocaleString()}</div>}
            {a.logs.length > 0 && (
              <pre style={{ fontSize: 11, color: '#a7f3d0', background: '#0b0f1a', padding: 8, borderRadius: 6, margin: 0, overflow: 'auto' }}>
                {a.logs.slice(-5).join('\n')}
              </pre>
            )}
          </div>
        ))}
      </div>

      {show && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setShow(false)}>
          <div className="card" style={{ padding: 20, width: 360 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>New Automation</h3>
              <button className="btn-ghost" onClick={() => setShow(false)} style={{ padding: 4 }}><X size={14} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input className="input" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
              <select className="input" value={svc} onChange={(e) => setSvc(e.target.value as any)}>
                <option value="n8n">n8n</option><option value="OpenShorts MCP">OpenShorts MCP</option><option value="FreeLLMAPI">FreeLLMAPI</option><option value="ECC">ECC</option>
              </select>
              <input className="input" placeholder="Trigger (e.g. Daily 08:00)" value={trigger} onChange={(e) => setTrigger(e.target.value)} />
              <button className="btn" onClick={() => { if (!name) return; addAutomation({ name, service: svc, trigger: trigger || 'Manual', enabled: true }); setShow(false); setName(''); setTrigger('') }}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
