import { useState, useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useStore } from '../../store'

import {
  Home, Briefcase, Film, CheckSquare, Zap, Calendar, BookOpen, Sparkles,
  Settings as SettingsIcon, Search, PanelLeftClose, PanelLeftOpen, Heart, Sun, Moon, X, ChevronDown, ChevronRight
} from 'lucide-react'

import {
  Canvas
} from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'

const NAV = [
  { to: '/', label: 'Overview', icon: Home },
  { to: '/projects', label: 'Projects', icon: Briefcase },
  { to: '/content', label: 'Content & Post Studio', icon: Film },
  { to: '/tasks', label: 'Tasks & Kanban', icon: CheckSquare },
  { to: '/automations', label: 'Automations & Services', icon: Zap },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/knowledge', label: 'Knowledge Hub', icon: BookOpen },
  { to: '/assistant', label: 'AI Assistant', icon: Sparkles },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
  { to: '/health', label: 'Health / Sveikata', icon: Heart },
]

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false)
  const [projectsExpanded, setProjectsExpanded] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const [quickCreateOpen, setQuickCreateOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const automations = useStore((s) => s.automations)
  const projects = useStore((s) => s.projects)
  const tasks = useStore((s) => s.tasks)
  const notes = useStore((s) => s.notes)
  const events = useStore((s) => s.events)
  const addProject = useStore((s) => s.addProject)
  const addTask = useStore((s) => s.addTask)
  const addContent = useStore((s) => s.addContent)
  const addNote = useStore((s) => s.addNote)
  const addEvent = useStore((s) => s.addEvent)
  const location = useLocation()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setQuickOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)' }}>
      <aside
        style={{
          width: collapsed ? 64 : 224,
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          transition: 'width .2s',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, justifyContent: collapsed ? 'center' : 'space-between' }}>
          {!collapsed && <span style={{ fontWeight: 700, fontSize: 14 }}>Command Center</span>}
          <button onClick={() => setCollapsed(!collapsed)} className="btn-ghost" style={{ padding: 4 }}>
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>
        {NAV.map((n) => (
          <div key={n.to}>
            <Link
              to={n.to}
              title={collapsed ? n.label : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 8,
                fontSize: 13,
                background: location.pathname === n.to || location.pathname.startsWith(n.to + '/') ? 'var(--surface2)' : 'transparent',
                color: location.pathname === n.to || location.pathname.startsWith(n.to + '/') ? '#fff' : 'var(--text)',
              }}
            >
              <n.icon size={16} />
              {!collapsed && (
                <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>{n.label}</span>
                  {n.label === 'Projects' && (
                    <button
                      onClick={(e) => { e.preventDefault(); setProjectsExpanded(!projectsExpanded) }}
                      style={{ background: 'none', border: 'none', padding: 0, color: 'var(--muted)', cursor: 'pointer' }}
                    >
                      {projectsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                  )}
                </div>
              )}
            </Link>
            {n.label === 'Projects' && projectsExpanded && !collapsed && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 24, marginTop: 4 }}>
                {projects.map((p) => (
                  <Link
                    key={p.id}
                    to={`/projects/${p.id}`}
                    style={{
                      padding: '4px 8px', fontSize: 12, borderRadius: 4,
                      color: location.pathname === `/projects/${p.id}` ? '#fff' : 'var(--muted)',
                      background: location.pathname === `/projects/${p.id}` ? 'var(--surface2)' : 'transparent',
                      textDecoration: 'none'
                    }}
                  >
                    {p.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
        <div style={{ marginTop: 'auto', fontSize: 11, color: 'var(--muted)', textAlign: 'center' }}>
          {!collapsed && 'v1.0 · Demo'}
        </div>
      </aside>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <header
          style={{
            height: 56,
            borderBottom: '1px solid var(--border)',
            background: 'var(--surface)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '0 16px',
            position: 'sticky',
            top: 0,
            zIndex: 10,
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 14 }}>Overview</div>
          <div style={{ flex: 1 }} />
          <button
          className="btn-ghost"
          style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}
          onClick={() => setQuickOpen(!quickOpen)}
        >
          <Search size={14} /> Ctrl+K
        </button>
        {quickOpen && (
          <div
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50
            }}
            onClick={() => setQuickOpen(false)}
          >
            <div
              className="card"
              style={{
                padding: 20, width: 480, background: 'var(--surface)',
                borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 16
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>Global Search</h3>
                <button className="btn-ghost" onClick={() => setQuickOpen(false)} style={{ padding: 4 }}>
                  <X size={14} />
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Search projects, tasks, posts, notes…"
                    style={{
                      flex: 1, padding: 10, fontSize: 14, border: '1px solid var(--border)',
                      borderRadius: 8, background: 'var(--surface2)', color: 'var(--text)'
                    }}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => e.key === 'Escape' && setQuickOpen(false)}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <h4 style={{ margin: '4px 0 8px', fontSize: 12, color: 'var(--muted)' }}>Projects</h4>
                    <ul style={{ margin: 0, padding: '0 8px' }}>
                      {projects
                        .filter((p) => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
                        .map((p) => (
                        <li key={p.id} style={{ fontSize: 12, marginBottom: 4 }}>
                          <Link
                            to={`/projects/${p.id}`}
                            style={{ color: 'var(--text)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
                          >
                            <Briefcase size={12} /> {p.name}
                          </Link>
                        </li>
                      ))}
                      {!projects.some((p) => p.name.toLowerCase().includes(searchTerm.toLowerCase())) && (
                        <li style={{ fontSize: 12, color: 'var(--muted)' }}>No projects found</li>
                      )}
                    </ul>
                  </div>
                  <div>
                    <h4 style={{ margin: '4px 0 8px', fontSize: 12, color: 'var(--muted)' }}>Tasks</h4>
                    <ul style={{ margin: 0, padding: '0 8px' }}>
                      {tasks
                        .filter((t) => t.title.toLowerCase().includes(searchTerm.toLowerCase()))
                        .map((t) => (
                        <li key={t.id} style={{ fontSize: 12, marginBottom: 4 }}>
                          <span style={{ color: 'var(--muted)' }}>•</span> {t.title} ({t.projectId})
                        </li>
                      ))}
                      {!tasks.some((t) => t.title.toLowerCase().includes(searchTerm.toLowerCase())) && (
                        <li style={{ fontSize: 12, color: 'var(--muted)' }}>No tasks found</li>
                      )}
                    </ul>
                  </div>
                  <div>
                    <h4 style={{ margin: '4px 0 8px', fontSize: 12, color: 'var(--muted)' }}>Notes</h4>
                    <ul style={{ margin: 0, padding: '0 8px' }}>
                      {notes
                        .filter((n) => n.title.toLowerCase().includes(searchTerm.toLowerCase()))
                        .map((n) => (
                        <li key={n.id} style={{ fontSize: 12, marginBottom: 4 }}>
                          <span style={{ color: 'var(--muted)' }}>•</span> {n.title}
                        </li>
                      ))}
                      {!notes.some((n) => n.title.toLowerCase().includes(searchTerm.toLowerCase())) && (
                        <li style={{ fontSize: 12, color: 'var(--muted)' }}>No notes found</li>
                      )}
                    </ul>
                  </div>
                  <div>
                    <h4 style={{ margin: '4px 0 8px', fontSize: 12, color: 'var(--muted)' }}>Events</h4>
                    <ul style={{ margin: 0, padding: '0 8px' }}>
                      {events
                        .filter((e) => e.title.toLowerCase().includes(searchTerm.toLowerCase()))
                        .map((e) => (
                        <li key={e.id} style={{ fontSize: 12, marginBottom: 4 }}>
                          <span style={{ color: 'var(--muted)' }}>•</span> {e.title} ({e.date})
                        </li>
                      ))}
                      {!events.some((e) => e.title.toLowerCase().includes(searchTerm.toLowerCase())) && (
                        <li style={{ fontSize: 12, color: 'var(--muted)' }}>No events found</li>
                      )}
                    </ul>
                  </div>
                  <div>
                    <h4 style={{ margin: '4px 0 8px', fontSize: 12, color: 'var(--muted)' }}>Settings</h4>
                    <ul style={{ margin: 0, padding: '0 8px' }}>
                      <li key="theme" style={{ fontSize: 12, marginBottom: 4 }}>
                        <a
                          style={{ color: 'var(--text)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
                          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        >
                          <Sun size={12} /> Toggle theme
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="btn-ghost"
            style={{ padding: 6 }}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <OrbitButton />
        </div>
        {notificationsOpen && (
          <div
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50
            }}
            onClick={() => setNotificationsOpen(false)}
          >
            <div
              style={{
                position: 'absolute', top: 20, right: 20, background: 'var(--surface)',
                borderRadius: 12, padding: 20, width: 360, maxHeight: '80vh',
                overflowY: 'auto', boxShadow: '0 4px 24px rgba(0,0,0,.2)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: 14 }}>Notifications</h3>
                <button className="btn-ghost" onClick={() => setNotificationsOpen(false)} style={{ padding: 4 }}>
                  <X size={14} />
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                {automations.filter((a) => a.enabled).map((a) => (
                  <div key={a.id} style={{ display: 'flex', gap: 8, padding: 6, borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>{a.name}</div>
                      <div style={{ fontSize: 10, color: 'var(--muted)' }}>{a.trigger} • {a.service}</div>
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--muted)' }}>
                      {a.lastRun ? `Last run: ${new Date(a.lastRun).toLocaleTimeString()}` : 'No runs yet'}
                    </div>
                  </div>
                ))}
                {automations.filter((a) => a.enabled).length === 0 && (
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>No active automations</div>
                )}
              </div>
            </div>
          </div>
        )}
        </header>
        <main style={{ flex: 1, padding: 20, overflow: 'auto' }}>
          <Outlet />
        </main>
      </div>
      {quickCreateOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}
          onClick={() => setQuickCreateOpen(false)}
        >
          <div className="card" style={{ padding: 20, width: 360 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Quick Create</h3>
              <button className="btn-ghost" onClick={() => setQuickCreateOpen(false)} style={{ padding: 4 }}>
                <X size={14} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { label: 'Task', action: () => addTask({ title: 'New task', projectId: projects[0]?.id ?? '', status: 'Todo', priority: 'Medium', dueDate: null }) },
                { label: 'Project', action: () => addProject({ name: 'New project', category: 'General', accent: 'cyan', status: 'Active', progress: 0, goal: '', notes: '' }) },
                { label: 'Post Draft', action: () => addContent({ brand: 'Higher Vibes', title: 'New post draft', status: 'Idea', body: '', hashtags: [], blocks: [] }) },
                { label: 'Note', action: () => addNote({ title: 'New note', category: 'Prompts', content: '', tags: [], pinned: false }) },
                { label: 'Event', action: () => addEvent({ projectId: projects[0]?.id ?? '', title: 'New event', date: new Date().toISOString().slice(0, 10), time: '09:00', type: 'Review' }) },
              ].map(({ label, action }) => (
                <button
                  key={label}
                  className="btn-ghost"
                  style={{ textAlign: 'left' }}
                  onClick={() => { action(); setQuickCreateOpen(false) }}
                >
                  + {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const OrbitButton = () => {
  return (
    <button
      style={{
        width: 40, height: 40, padding: 0, background: 'transparent',
        border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}
      aria-label="Orbit button"
    >
      <Canvas style={{ width: 40, height: 40 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[5, 5, 5]} intensity={0.5} />
        <pointLight position={[-5, -5, 5]} intensity={0.5} color="#4a6cff" />
        <mesh>
          <sphereGeometry args={[2, 64, 64]} />
          <meshStandardMaterial color="#2563eb" emissive="#4a6cff" emissiveIntensity={0.4} />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => (
          <mesh key={i}>
            <icosahedronGeometry args={[0.6, 0]} />
            <meshStandardMaterial color="#a78bfa" transparent opacity={0.6} />
          </mesh>
        ))}
        <OrbitControls />
      </Canvas>
    </button>
  )
}