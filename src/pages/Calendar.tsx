import { useState, useMemo } from 'react'
import { useStore } from '../store'
import { Plus, X, ChevronLeft, ChevronRight } from 'lucide-react'
import type { CalendarEvent } from '../store'

export default function CalendarPage() {
  const events = useStore((s) => s.events)
  const projects = useStore((s) => s.projects)
  const addEvent = useStore((s) => s.addEvent)
  const today = new Date()
void today
  const [viewDate, setViewDate] = useState(new Date())
  const [show, setShow] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [type, setType] = useState<CalendarEvent['type']>('Upload')
  const [pid, setPid] = useState(projects[0]?.id ?? '')

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const eventsByDay = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {}
    events.forEach((e) => {
      map[e.date] = [...(map[e.date] || []), e]
    })
    return map
  }, [events])

  const add = () => {
    if (!title.trim() || !date) return
    addEvent({ title: title.trim(), projectId: pid, date, time, type })
    setShow(false); setTitle(''); setDate(''); setTime('')
  }

  const dayLabel = (d: number) => {
    const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const isToday = dStr === today.toISOString().slice(0, 10)
    const dayEvents = eventsByDay[dStr]
    return (
      <div key={d} style={{ aspectRatio: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, position: 'relative', border: isToday ? '2px solid var(--ring)' : '1px solid transparent', borderRadius: 8, background: isToday ? 'var(--surface2)' : 'transparent', cursor: 'pointer' }} onClick={() => { setDate(dStr); setTime('09:00'); setType('Upload'); setShow(true) }}>
        <div style={{ fontSize: 13, fontWeight: isToday ? 700 : 400 }}>{d}</div>
        {dayEvents?.slice(0, 3).map((e) => (
          <div key={e.id} style={{ fontSize: 10, color: '#4a6cff', lineHeight: 1.2 }}>{e.title}</div>
        ))}
        {dayEvents && dayEvents.length > 3 && <div style={{ fontSize: 9, color: 'var(--muted)' }}>+{dayEvents.length - 3}</div>}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Calendar</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="btn-ghost" style={{ padding: 4 }} onClick={() => setViewDate(new Date(year, month - 1, 1))}><ChevronLeft size={14} /></button>
          <span style={{ fontSize: 13, fontWeight: 600, minWidth: 120, textAlign: 'center' }}>{viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
          <button className="btn-ghost" style={{ padding: 4 }} onClick={() => setViewDate(new Date(year, month + 1, 1))}><ChevronRight size={14} /></button>
          <button className="btn" onClick={() => { setViewDate(new Date()); setShow(true) }}><Plus size={14} /> Add Event</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d) => (
          <div key={d} style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600, paddingBottom: 4 }}>{d}</div>
        ))}
        {Array.from({ length: firstDay }).map((_, i) => <div key={i} />)}
        {[...Array(daysInMonth).keys()].map(dayLabel)}
      </div>

      {show && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setShow(false)}>
          <div className="card" style={{ padding: 20, width: 360 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>New Event</h3>
              <button className="btn-ghost" onClick={() => setShow(false)} style={{ padding: 4 }}><X size={14} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input className="input" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              <select className="input" value={type} onChange={(e) => setType(e.target.value as any)}>
                <option>Upload</option><option>Trading Review</option><option>Batch Edit</option><option>Publish</option><option>Review</option>
              </select>
              <select className="input" value={pid} onChange={(e) => setPid(e.target.value)}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <button className="btn" onClick={add}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
