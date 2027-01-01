import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../store'
import {
  ArrowLeft, Plus, Check, Save, Trash2, MessageSquare, Layout as LayoutIcon
} from 'lucide-react'

export default function ProjectDetail() {
  const { id } = useParams()
  const projects = useStore((s) => s.projects)
  const tasks = useStore((s) => s.tasks)
  const notes = useStore((s) => s.notes)
  const addTask = useStore((s) => s.addTask)
  const addNote = useStore((s) => s.addNote)
  const deleteNote = useStore((s) => s.deleteNote)
  const togglePinNote = useStore((s) => s.togglePinNote)
  const updateTask = useStore((s) => s.updateTask)
  const updateProject = useStore((s) => s.updateProject)

  const project = projects.find((p) => p.id === id)
  const projectTasks = tasks.filter((t) => t.projectId === id)
  const projectNotes = notes.filter((n) => n.projectId === id)

  const [tab, setTab] = useState<'overview' | 'tasks' | 'notes' | 'embedded'>('overview')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const [noteTitle, setNoteTitle] = useState('')
  const [note, setNote] = useState('')
  const [noteCategory, setNoteCategory] = useState<'Prompts' | 'Brand Rules' | 'SOPs' | 'Trading Notes'>('SOPs')

  if (!project) return <div className="card" style={{ padding: 16 }}>Project not found.</div>

  const pct = project.progress

  const quickTask = () => {
    if (!title.trim()) return
    addTask({ title: title.trim(), projectId: project.id, status: 'Todo', priority: 'Medium', dueDate: due || null })
    setTitle(''); setDue('')
  }
  const quickNote = () => {
    if (!note.trim() && !noteTitle.trim()) return
    addNote({
      title: noteTitle.trim() || 'Note',
      category: noteCategory,
      content: note.trim(),
      tags: ['project', project.id],
      pinned: false,
      projectId: project.id,
    })
    setNoteTitle(''); setNote('')
  }

  const tabStyle = (active: boolean) => ({
    padding: '8px 14px',
    fontSize: 13,
    fontWeight: active ? 600 : 400,
    color: active ? 'var(--text)' : 'var(--muted)',
    borderBottom: active ? '2px solid var(--accent, #3b82f6)' : '2px solid transparent',
    background: 'none',
    cursor: 'pointer',
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Link className="btn-ghost" style={{ padding: 4 }} to="/projects"><ArrowLeft size={12} /></Link>
        <h1 style={{ margin: 0, fontSize: 18 }}>{project.name}</h1>
        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{project.category}</span>
      </div>

      <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border)' }}>
        <button style={tabStyle(tab === 'overview')} onClick={() => setTab('overview')}>Overview</button>
        <button style={tabStyle(tab === 'tasks')} onClick={() => setTab('tasks')}>Tasks ({projectTasks.length})</button>
        <button style={tabStyle(tab === 'notes')} onClick={() => setTab('notes')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <MessageSquare size={12} /> Notes ({projectNotes.length})
          </span>
        </button>
        {project.id === '3d-buto-planuotojas' && (
          <button style={tabStyle(tab === 'embedded')} onClick={() => setTab('embedded')}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <LayoutIcon size={12} /> Embedded View
            </span>
          </button>
        )}
      </div>

      {tab === 'overview' && (
        <div className="card" style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <div style={{ fontSize: 12, marginBottom: 4 }}>Progress: {pct}%</div>
            <input type="range" min="0" max="100" value={pct} onChange={(e) => updateProject(project.id, { progress: Number(e.target.value) })} style={{ width: '100%' }} />
            <select className="input" style={{ marginTop: 8 }} value={project.status} onChange={(e) => updateProject(project.id, { status: e.target.value as any })}>
              <option>Active</option><option>Rendering</option><option>Reviewing</option><option>Paused</option>
            </select>
            <input className="input" style={{ marginTop: 8 }} placeholder="Goal" value={project.goal} onChange={(e) => updateProject(project.id, { goal: e.target.value })} />
            <textarea className="input" style={{ marginTop: 8, minHeight: 80 }} placeholder="Notes" value={project.notes} onChange={(e) => updateProject(project.id, { notes: e.target.value })} />
            <input
              className="input"
              style={{ marginTop: 8 }}
              placeholder="Google Drive link (spreadsheet/folder)"
              value={project.driveUrl ?? ''}
              onChange={(e) => updateProject(project.id, { driveUrl: e.target.value })}
            />
            <input
              className="input"
              style={{ marginTop: 8 }}
              placeholder="Vercel / live link"
              value={project.vercelUrl ?? ''}
              onChange={(e) => updateProject(project.id, { vercelUrl: e.target.value })}
            />
          </div>
          <div>
            <h3 style={{ margin: '0 0 8px', fontSize: 13 }}>Content / Asset Checklist</h3>
            {['Script','Visuals','Edit','Cut Shorts','Posted'].map((step, i) => {
              const done = i < (pct / 100) * 5
              return (
                <button
                  key={step}
                  onClick={() => updateProject(project.id, { progress: done ? Math.max(0, i * 20) : Math.min(100, (i + 1) * 20) })}
                  style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, padding: '4px 0', background: 'none', border: 'none', color: done ? '#22c55e' : 'var(--muted)', cursor: 'pointer', textAlign: 'left' }}
                >
                  <Check size={14} style={{ color: done ? '#22c55e' : 'var(--muted)' }} /> {step}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h3 style={{ margin: 0, fontSize: 13 }}>Tasks</h3>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>{projectTasks.length}</span>
          </div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
            <input className="input" placeholder="Quick add task" value={title} onChange={(e) => setTitle(e.target.value)} />
            <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} style={{ width: 160 }} />
            <button className="btn" onClick={quickTask}><Plus size={14} /> Add</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {projectTasks.map((t) => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <input type="checkbox" checked={t.status === 'Completed'} onChange={() => updateTask(t.id, { status: t.status === 'Completed' ? 'Todo' : 'Completed' })} />
                <span style={{ flex: 1 }}>{t.title}</span>
                <span style={{ fontSize: 10, color: 'var(--muted)' }}>{t.priority}</span>
                <span style={{ fontSize: 10, color: 'var(--muted)' }}>{t.dueDate ?? '—'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <div className="card" style={{ padding: 16 }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 13 }}>Add note / comment</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px', gap: 6 }}>
            <input className="input" placeholder="Note title" value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} />
            <select className="input" value={noteCategory} onChange={(e) => setNoteCategory(e.target.value as any)}>
              <option>Prompts</option><option>Brand Rules</option><option>SOPs</option><option>Trading Notes</option>
            </select>
          </div>
          <textarea className="input" style={{ minHeight: 70, marginTop: 6 }} placeholder="Note content / comment..." value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn" style={{ marginTop: 8 }} onClick={quickNote}><Save size={12} /> Add note</button>

          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {projectNotes.length === 0 && (
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>No notes yet for this project.</div>
            )}
            {projectNotes.map((n) => (
              <div key={n.id} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 13 }}>{n.title}</strong>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="btn-ghost" style={{ padding: 4, fontSize: 10 }} onClick={() => togglePinNote(n.id)}>
                      {n.pinned ? 'Pinned' : 'Pin'}
                    </button>
                    <button className="btn-ghost" style={{ padding: 4 }} onClick={() => deleteNote(n.id)}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{n.category}</div>
                <div style={{ fontSize: 12, marginTop: 6, whiteSpace: 'pre-wrap' }}>{n.content}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'embedded' && project.id === '3d-buto-planuotojas' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden', height: '70vh' }}>
          <iframe
            src={project.vercelUrl}
            title="Embedded Project"
            style={{ width: '100%', height: '100%', border: 'none' }}
          />
        </div>
      )}

    </div>
  )
}