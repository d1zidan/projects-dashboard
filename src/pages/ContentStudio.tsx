import { useState } from 'react'
import { useStore } from '../store'
import { Plus, Copy, Trash2, X } from 'lucide-react'

const BRANDS = ['Higher Vibes','Health Code','Purely Satisfying','Zero to Restored','Market Pulsas','3D Buto Planuotojas']
const STATUSES = ['Idea','Scripting','Assets/AI Gen','Editing','Ready to Copy','Published']

export default function ContentStudio() {
  const content = useStore((s) => s.content)
  const addContent = useStore((s) => s.addContent)
  const updateContent = useStore((s) => s.updateContent)
  const deleteContent = useStore((s) => s.deleteContent)
  const [brand, setBrand] = useState('All')
  const [show, setShow] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [newBrand, setNewBrand] = useState('Higher Vibes')
  const [copied, setCopied] = useState<string | null>(null)

  const filtered = content.filter((c) => brand === 'All' || c.brand === brand)
  const copy = (text: string, key: string) => {
    try {
      navigator.clipboard.writeText(text)
    } catch {
      // clipboard unavailable (e.g. insecure context) — silently no-op
    }
    setCopied(key)
    setTimeout(() => setCopied(null), 1500)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Content & Post Studio</h1>
        <button className="btn" onClick={() => setShow(true)}><Plus size={14} /> New Draft</button>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {['All', ...BRANDS].map((b) => (
          <button key={b} className="btn-ghost" style={{ padding: '4px 10px', fontSize: 12, background: brand === b ? 'var(--surface2)' : 'transparent' }} onClick={() => setBrand(b)}>{b}</button>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.map((c) => (
          <div key={c.id} className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 14 }}>{c.title}</h3>
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>{c.brand} · {c.status}</span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <select className="input" style={{ width: 140 }} value={c.status} onChange={(e) => updateContent(c.id, { status: e.target.value as any })}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <button className="btn-ghost" style={{ padding: 4 }} onClick={() => deleteContent(c.id)}><Trash2 size={12} /></button>
              </div>
            </div>
            {c.blocks.map((b, i) => {
              const key = c.id + i
              const text = b.body + '\n\n' + b.hashtags.join(' ')
              return (
                <div key={i} style={{ background: 'var(--surface2)', borderRadius: 8, padding: 12, marginBottom: 8, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>{b.type}</span>
                    <button className="btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => copy(text, key)}>
                      {copied === key ? 'Copied!' : 'Copy'} <Copy size={11} />
                    </button>
                  </div>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: 12, color: 'var(--text)' }}>{b.body}</pre>
                  <div style={{ marginTop: 6, fontSize: 11, color: 'var(--muted)' }}>{b.hashtags.join(' ')}</div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
      {show && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setShow(false)}>
          <div className="card" style={{ padding: 20, width: 360 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>New Draft</h3>
              <button className="btn-ghost" onClick={() => setShow(false)} style={{ padding: 4 }}><X size={14} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input className="input" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <select className="input" value={newBrand} onChange={(e) => setNewBrand(e.target.value)}>
                {BRANDS.map((b) => <option key={b}>{b}</option>)}
              </select>
              <input className="input" placeholder="Body" value={body} onChange={(e) => setBody(e.target.value)} />
              <button className="btn" onClick={() => { if (!title || !body) return; addContent({ brand: newBrand, title, status: 'Idea', body, hashtags: [], blocks: [] }); setShow(false); setTitle('') }}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
