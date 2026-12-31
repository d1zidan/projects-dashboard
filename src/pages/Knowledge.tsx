import { useState } from 'react'
import { useStore } from '../store'
import { Plus, X, Pin, Trash2, Edit3 } from 'lucide-react'
import type { KnowledgeNote } from '../store'

const CATS = ['Prompts','Brand Rules','SOPs','Trading Notes'] as const

export default function Knowledge() {
  const notes = useStore((s) => s.notes)
  const addNote = useStore((s) => s.addNote)
  const updateNote = useStore((s) => s.updateNote)
  const deleteNote = useStore((s) => s.deleteNote)
  const [cat, setCat] = useState<string>('All')
  const [search, setSearch] = useState('')
  const [show, setShow] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<KnowledgeNote['category']>('Prompts')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState('')
  const [editing, setEditing] = useState<string | null>(null)

  const filtered = notes.filter((n) =>
    (cat === 'All' || n.category === cat) &&
    (n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase()))
  )

  const submit = () => {
    if (!title.trim()) return
    const payload = { title: title.trim(), category, content, tags: tags.split(',').map((t) => t.trim()).filter(Boolean), pinned: false }
    if (editing) updateNote(editing, payload)
    else addNote(payload)
    setShow(false); setTitle(''); setContent(''); setTags(''); setEditing(null)
  }

  const startEdit = (n: KnowledgeNote) => {
    setEditing(n.id); setTitle(n.title); setCategory(n.category); setContent(n.content); setTags(n.tags.join(', ')); setShow(true)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Knowledge Hub</h1>
        <button className="btn" onClick={() => { setEditing(null); setTitle(''); setContent(''); setTags(''); setShow(true) }}><Plus size={14} /> New Note</button>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input className="input" placeholder="Search notes" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" style={{ width: 160 }} value={cat} onChange={(e) => setCat(e.target.value)}>
          <option>All</option>{CATS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
        {filtered.map((n) => (
          <div key={n.id} className="card" style={{ padding: 14, position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 6 }}>
              <h3 style={{ margin: 0, fontSize: 14 }}>{n.title}</h3>
              <div style={{ display: 'flex', gap: 4 }}>
                <button className="btn-ghost" style={{ padding: 4 }} onClick={() => updateNote(n.id, { pinned: !n.pinned })}><Pin size={12} style={{ color: n.pinned ? '#f59e0b' : 'var(--muted)' }} /></button>
                <button className="btn-ghost" style={{ padding: 4 }} onClick={() => startEdit(n)}><Edit3 size={12} /></button>
                <button className="btn-ghost" style={{ padding: 4 }} onClick={() => deleteNote(n.id)}><Trash2 size={12} /></button>
              </div>
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 6 }}>{n.category} · {n.tags.join(', ')}</div>
            <div style={{ fontSize: 12, whiteSpace: 'pre-wrap' }}>{n.content}</div>
          </div>
        ))}
      </div>
      {show && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setShow(false)}>
          <div className="card" style={{ padding: 20, width: 480 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>{editing ? 'Edit Note' : 'New Note'}</h3>
              <button className="btn-ghost" onClick={() => setShow(false)} style={{ padding: 4 }}><X size={14} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input className="input" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <select className="input" value={category} onChange={(e) => setCategory(e.target.value as any)}>
                {CATS.map((c) => <option key={c}>{c}</option>)}
              </select>
              <textarea className="input" rows={6} placeholder="Content" value={content} onChange={(e) => setContent(e.target.value)} />
              <input className="input" placeholder="Tags (comma separated)" value={tags} onChange={(e) => setTags(e.target.value)} />
              <button className="btn" onClick={submit}>{editing ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
