import { useState } from 'react'
import { useStore } from '../store'
import type { TaskStatus } from '../store'
import { Plus, Trash2, Kanban, List } from 'lucide-react'

const COLS: TaskStatus[] = ['Todo','In Progress','In Review','Completed']

export default function Tasks() {
  const tasks = useStore((s) => s.tasks)
  const projects = useStore((s) => s.projects)
  const addTask = useStore((s) => s.addTask)
  const updateTask = useStore((s) => s.updateTask)
  const deleteTask = useStore((s) => s.deleteTask)
  const [view, setView] = useState<'list'|'kanban'>('list')
  const [title, setTitle] = useState('')
  const [pid, setPid] = useState(projects[0]?.id ?? '')
  const [priority, setPriority] = useState<'High'|'Medium'|'Low'>('Medium')
  const [due, setDue] = useState('')
  const [filterP, setFilterP] = useState('All')
  const [search, setSearch] = useState('')
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [hoverCol, setHoverCol] = useState<TaskStatus | null>(null)

  const filtered = tasks.filter((t) =>
    (filterP === 'All' || t.priority === filterP) && (t.title.toLowerCase().includes(search.toLowerCase()))
  )

  const add = () => {
    if (!title.trim()) return
    addTask({ title: title.trim(), projectId: pid, status: 'Todo', priority, dueDate: due || null })
    setTitle(''); setDue('')
  }

  const dropOn = (col: TaskStatus) => {
    if (draggingId) {
      updateTask(draggingId, { status: col })
    }
    setDraggingId(null)
    setHoverCol(null)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Tasks & Kanban</h1>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className={view === 'list' ? 'btn' : 'btn-ghost'} onClick={() => setView('list')}>List</button>
          <button className={view === 'kanban' ? 'btn' : 'btn-ghost'} onClick={() => setView('kanban')}>Kanban</button>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <input className="input" placeholder="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" style={{ width: 140 }} value={filterP} onChange={(e) => setFilterP(e.target.value)}>
          <option>All</option><option>High</option><option>Medium</option><option>Low</option>
        </select>
        <select className="input" style={{ width: 180 }} value={pid} onChange={(e) => setPid(e.target.value)}>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        <input className="input" placeholder="New task" value={title} onChange={(e) => setTitle(e.target.value)} />
        <select className="input" style={{ width: 100 }} value={priority} onChange={(e) => setPriority(e.target.value as any)}>
          <option>High</option><option>Medium</option><option>Low</option>
        </select>
        <button className="btn" onClick={add}><Plus size={14} /> Add</button>
      </div>

      {view === 'list' ? (
        <div className="card" style={{ padding: 8 }}>
          {filtered.map((t) => {
            const p = projects.find((x) => x.id === t.projectId)
            return (
              <div key={t.id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '8px 12px', borderBottom: '1px solid var(--border)' }}>
                <input type="checkbox" checked={t.status === 'Completed'} onChange={() => updateTask(t.id, { status: t.status === 'Completed' ? 'Todo' : 'Completed' })} />
                <span style={{ flex: 1, fontSize: 13 }}>{t.title}</span>
                <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: t.priority === 'High' ? '#f59e0b22' : '#1e2642' }}>{t.priority}</span>
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>{p?.name}</span>
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>{t.dueDate ?? '—'}</span>
                <button className="btn-ghost" style={{ padding: 4 }} onClick={() => deleteTask(t.id)}><Trash2 size={12} /></button>
              </div>
            )
          })}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {COLS.map((col) => (
            <div
              key={col}
              className="card"
              style={{ padding: 12, outline: hoverCol === col ? '2px dashed var(--accent)' : 'none' }}
              onDragOver={(e) => { e.preventDefault(); setHoverCol(col) }}
              onDragLeave={() => setHoverCol((c) => c === col ? null : c)}
              onDrop={(e) => { e.preventDefault(); dropOn(col) }}
            >
              <h3 style={{ margin: '0 0 8px', fontSize: 12 }}>{col} ({filtered.filter((t) => t.status === col).length})</h3>
              {filtered.map((t) => {
                const isInCol = t.status === col
                return (
                  <div
                    key={t.id}
                    draggable
                    style={{
                      background: isInCol ? 'var(--surface2)' : 'var(--surface0)', borderRadius: 8, padding: 8, marginBottom: 6,
                      fontSize: 12, userSelect: 'none', cursor: 'grab', opacity: draggingId === t.id ? 0.4 : 1,
                      ...(draggingId && !isInCol ? 'border: 2px solid var(--accent)' : ''),
                    }}
                    onDragStart={() => setDraggingId(t.id)}
                    onDragEnd={() => { setDraggingId(null); setHoverCol(null) }}
                  >
                    {t.title}
                    <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                      {COLS.filter((c) => c !== col).map((c) => (
                        <button key={c} className="btn-ghost" style={{ fontSize: 9, padding: '2px 4px' }} onClick={() => updateTask(t.id, { status: c })}>→ {c}</button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}