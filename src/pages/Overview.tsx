import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip as RTooltip } from 'recharts'
import { useEffect, useState } from 'react'
import { SERVICE_POLL_INTERVAL, type Project } from '../store'
import { useStore } from '../store'
import {
  CheckCircle2, Clock, Edit3, ArrowRight, Zap, X, Save, ExternalLink
} from 'lucide-react'
import { Link } from 'react-router-dom'

const STATUS_COLOR: Record<string, string> = {
  Active: '#22c55e', Rendering: '#f59e0b', Reviewing: '#3b82f6', Paused: '#94a3b8',
}
const STATUS_LABEL: Record<string, string> = {
  Active: 'Active', Rendering: 'Rendering', Reviewing: 'Reviewing', Paused: 'Paused',
}

export default function Overview() {
  const projects = useStore((s) => s.projects)
  const tasks = useStore((s) => s.tasks)
  const content = useStore((s) => s.content)
  const automations = useStore((s) => s.automations)
  const services = useStore((s) => s.services)
  const setSimulated = useStore((s) => s.setSimulated)
  const checkServices = useStore((s) => s.checkServices)
  const updateTask = useStore((s) => s.updateTask)
  const updateProject = useStore((s) => s.updateProject)

  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [goalDraft, setGoalDraft] = useState('')
  const [notesDraft, setNotesDraft] = useState('')
  const [driveDraft, setDriveDraft] = useState('')
  const [vercelDraft, setVercelDraft] = useState('')
  const [range, setRange] = useState<7 | 30 | 90>(7)

  const openTasks = tasks.filter((t) => t.status !== 'Completed')
  const readyContent = content.filter((c) => c.status === 'Ready to Copy')
  const onlineAutos = automations.filter((a) => a.enabled)

  const openEditModal = (p: Project) => {
    setEditingProject(p)
    setGoalDraft(p.goal || '')
    setNotesDraft(p.notes || '')
    setDriveDraft(p.driveUrl || '')
    setVercelDraft(p.vercelUrl || '')
  }

  const saveProjectEdit = () => {
    if (!editingProject) return
    updateProject(editingProject.id, {
      goal: goalDraft,
      notes: notesDraft,
      driveUrl: driveDraft,
      vercelUrl: vercelDraft,
    })
    setEditingProject(null)
  }

  useEffect(() => {
    checkServices()
    const interval = setInterval(checkServices, SERVICE_POLL_INTERVAL)
    return () => clearInterval(interval)
  }, [checkServices])

  const kpis = [
    { label: 'Active Projects', value: projects.filter((p) => p.status === 'Active').length, sub: 'of ' + projects.length, icon: CheckCircle2, color: '#22c55e' },
    { label: 'Open Tasks', value: openTasks.length, sub: 'due soon', icon: Clock, color: '#f59e0b' },
    { label: 'Ready to Post', value: readyContent.length, sub: 'content blocks', icon: CheckCircle2, color: '#3b82f6' },
    { label: 'Automations Online', value: onlineAutos.length, sub: 'demo mode', icon: Zap, color: '#a78bfa' },
  ]

  const daysBack = range

  const completedByDay: Record<string, number> = {}
  tasks.forEach((t) => {
    if (t.status === 'Completed' && t.dueDate) {
      completedByDay[t.dueDate] = (completedByDay[t.dueDate] || 0) + 1
    }
  })

  const chartDays: { day: string; completed: number }[] = []
  for (let i = daysBack - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000)
    const dStr = d.toISOString().slice(0, 10)
    chartDays.push({ day: d.toLocaleDateString(undefined, { weekday: 'short' }), completed: completedByDay[dStr] ?? 0 })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Overview</h1>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13 }}>Portfolio cockpit — live state from localStorage.</p>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {kpis.map((k) => (
          <div key={k.label} className="card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: k.color + '1a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title={k.label}>
              <k.icon size={16} />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{k.value}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{k.label}</div>
              <div style={{ fontSize: 10, color: 'var(--muted)' }}>{k.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Portfolio Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 12 }}>
        {projects.map((p) => (
          <div key={p.id} className="card" style={{ padding: 16, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', right: 0, bottom: 0, width: 44, height: 44, background: STATUS_COLOR[p.status] + '1a', clipPath: 'polygon(100% 100%, 100% 0, 0 0)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 8, marginBottom: 6 }}>
              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{p.name}</h3>
              <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 6, background: STATUS_COLOR[p.status] + '12', color: STATUS_COLOR[p.status], border: '1px solid', borderColor: STATUS_COLOR[p.status] + '44' }}>
                {STATUS_LABEL[p.status]}
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>{p.category}</div>
            <div style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                <span>Progress</span>
                <span>{p.progress}%</span>
              </div>
              <div style={{ height: 6, background: '#1e2642', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: p.progress + '%', height: '100%', background: STATUS_COLOR[p.status] }} />
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.4 }}>{p.goal}</div>
            <div style={{ marginTop: 10, display: 'flex', gap: 6 }}>
              <button className="btn-ghost" style={{ flex: 1, fontSize: 11, padding: 6 }} onClick={() => openEditModal(p)}>
                <Edit3 size={12} /> Goal & notes
              </button>
              <Link className="btn-ghost" style={{ flex: 1, fontSize: 11, padding: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, textDecoration: 'none' }} to={`/projects/${p.id}`}>
                <ArrowRight size={12} /> Open project
              </Link>
            </div>
          </div>
        ))}
      </div>

      {editingProject && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 }}>
          <div className="card" style={{ width: '100%', maxWidth: 480, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Goal & notes — {editingProject.name}</h3>
              <button className="btn-ghost" style={{ padding: 4 }} onClick={() => setEditingProject(null)}><X size={16} /></button>
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Goal</label>
              <input className="input" value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Notes</label>
              <textarea className="input" style={{ minHeight: 90 }} value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Google Drive link</label>
              <input className="input" placeholder="Google Drive link (spreadsheet/folder)" value={driveDraft} onChange={(e) => setDriveDraft(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Vercel / live link</label>
              <input className="input" placeholder="Vercel / live link" value={vercelDraft} onChange={(e) => setVercelDraft(e.target.value)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <Link className="btn-ghost" style={{ fontSize: 11, padding: '6px 10px', display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }} to={`/projects/${editingProject.id}`} onClick={() => setEditingProject(null)}>
                <ExternalLink size={12} /> Atidaryti projektą
              </Link>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-ghost" onClick={() => setEditingProject(null)}>Atšaukti</button>
                <button className="btn" onClick={saveProjectEdit}><Save size={13} /> Išsaugoti</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Today's priorities + Output chart */}
      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 16, alignItems: 'start' }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 14 }}>Today's Priorities</h3>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>{openTasks.length} open</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {openTasks.slice(0, 6).map((t) => {
              const p = projects.find((x) => x.id === t.projectId)
              return (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                  <input
                    type="checkbox"
                    style={{ accentColor: '#3b82f6' }}
                    onChange={(e) => {
                      const nextStatus = e.target.checked ? 'Completed' : 'Todo'
                      updateTask(t.id, { status: nextStatus })
                    }}
                  />
                  <span style={{ flex: 1 }}>{t.title}</span>
                  <span style={{ fontSize: 10, padding: '1px 5px', borderRadius: 4, background: '#1e2642', border: '1px solid var(--border)' }}>
                    {t.priority}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--muted)' }}>{p?.name}</span>
                </div>
              )
            })}
          </div>
        </div>
        <div className="card" style={{ padding: 16, flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 14 }}>Output & Productivity</h3>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>
              {([7, 30, 90] as const).map((r) => (
                <button
                  key={r}
                  className="btn-ghost"
                  style={{ padding: '2px 6px', fontSize: 10, background: range === r ? 'var(--surface2)' : 'transparent' }}
                  onClick={() => setRange(r)}
                >
                  {r}d
                </button>
              ))}
            </div>
          </div>
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartDays}>
                <RTooltip />
                <XAxis dataKey="day" />
                <YAxis />
                <Bar dataKey="completed" fill="#3b82f6" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Local Stack Monitor */}
      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 14 }}>Local Stack Monitor</h3>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>{services.filter(s => s.online).length} of {services.length} online</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {services.map((srv, i) => {
            const online = srv.online
            return (
              <div key={srv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: i < services.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{srv.name}</div>
                  <div style={{ fontSize: 10, color: 'var(--muted)' }}>
                    {srv.url}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: online ? '#22c55e' : 'var(--muted)' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: online ? '#22c55e' : 'var(--muted)' }} />
                    {online ? 'Online' : 'Demo / Simulated'}
                  </span>
                  <button
                    onClick={() => setSimulated(srv.id, !online)}
                    className="btn-ghost"
                    style={{ padding: '4px 8px', fontSize: 10 }}
                  >
                    {online ? 'Simulate Offline' : 'Ping / Connect'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
