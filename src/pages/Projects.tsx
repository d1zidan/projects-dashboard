import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store'
import { Plus, Edit3, Trash2, X } from 'lucide-react'

export default function Projects() {
  const projects = useStore((s) => s.projects)
  const addProject = useStore((s) => s.addProject)
    const deleteProject = useStore((s) => s.deleteProject)
  const [show, setShow] = useState(false)
  const [name, setName] = useState('')
  const [cat, setCat] = useState('AI & Finance')
  const [goal, setGoal] = useState('')
  const [status, setStatus] = useState<'Active' | 'Rendering' | 'Reviewing' | 'Paused'>('Active')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Projects</h1>
        <button className="btn" onClick={() => setShow(true)}><Plus size={14} /> Add Project</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
        {projects.map((p) => (
          <div key={p.id} className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 6 }}>
              <h3 style={{ margin: 0, fontSize: 14 }}>{p.name}</h3>
              <button className="btn-ghost" style={{ padding: 4 }} onClick={() => deleteProject(p.id)}><Trash2 size={12} /></button>
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>{p.category}</div>
            <div style={{ height: 6, background: '#1e2642', borderRadius: 3, overflow: 'hidden', marginBottom: 8 }}>
              <div style={{ width: p.progress + '%', height: '100%', background: '#3b82f6' }} />
            </div>
            <div style={{ fontSize: 12, marginBottom: 8 }}>{p.goal}</div>
            <Link to={`/projects/${p.id}`} className="btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '4px 8px' }}>
              Open <Edit3 size={11} />
            </Link>
          </div>
        ))}
      </div>
      {show && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setShow(false)}>
          <div className="card" style={{ padding: 20, width: 360 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Add Project</h3>
              <button className="btn-ghost" onClick={() => setShow(false)} style={{ padding: 4 }}><X size={14} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input className="input" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
              <input className="input" placeholder="Category" value={cat} onChange={(e) => setCat(e.target.value)} />
              <input className="input" placeholder="Goal" value={goal} onChange={(e) => setGoal(e.target.value)} />
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value as any)}>
                <option>Active</option><option>Rendering</option><option>Reviewing</option><option>Paused</option>
              </select>
              <button className="btn" onClick={() => { if (!name) return; addProject({ name, category: cat, accent: 'blue', status, progress: 0, goal, notes: '' }); setShow(false); setName(''); setGoal('') }}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
