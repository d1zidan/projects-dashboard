import { useState, useCallback, lazy, Suspense } from 'react'
import { useStore } from '../store'
import { Sparkles, Send, Plus, Trash2, Pencil } from 'lucide-react'

// Simple local LLM simulation - generates demo responses
function simulateLocalLLM(userText: string): string {
  const lower = userText.toLowerCase()
  if (lower.includes('help')) {
    return 'I can help with: creating tasks, viewing projects, checking calendars, and managing automations. Try asking me to "Create a task for Invest-Agent" or "Show my calendar."'
  }
  if (lower.includes('calendar') || lower.includes('date')) {
    const inAWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    return `I don't have access to your real calendar, but here are upcoming events from your data:\n- Broker API health review (inv-agent) on ${new Date().toLocaleDateString()}\n- Weekly macro digest publish (market-pulsas) on ${inAWeek.toLocaleDateString()}`
  }
  if (lower.includes('invest-agent') || lower.includes('investor')) {
    return 'Invest-Agent progress: 72% complete. Recent activity: backtest Q4 risk model in progress, broker API health check pending. Risk thresholds: max 5% per trade, stop loss at 2%, daily drawdown limit 6%.'
  }
  if (lower.includes('market') || lower.includes('pulsas')) {
    return 'Market Pulsas: 55% complete. Weekly macro summary draft pending, macro news sources curated. Distribution pipeline build in progress.'
  }
  if (lower.includes('zero') || lower.includes('restored')) {
    return 'Zero to Restored: 40% complete. Episode 3 in post-production, Shorts cutdown pending. Restoration video pipeline active.'
  }
  if (lower.includes('purely')) {
    return 'Purely Satisfying: 85% complete. Batch generation done, hook tests under review. High-retention Shorts/Reels/TikTok pipeline active.'
  }
  if (lower.includes('health')) {
    return 'Health Code: 60% complete. Fact-checking pass in progress before publishing. Health/wellness content & AI visual pipeline active.'
  }
  if (lower.includes('higher')) {
    return 'Higher Vibes: 50% complete. Copy blocks live, growing post library. Instagram & TikTok mindset/growth brand active.'
  }
  if (lower.includes('3d') || lower.includes('buto') || lower.includes('orbit')) {
    return '3D Buto Planuotojas: 60% complete. Standalone Vite + React Three Fiber app with a 3D orbit button and rotating orb visual. Added to the dashboard so it appears alongside Health Code and Higher Vibes.'
  }
  return `I can help with your projects. Try asking about Invest-Agent, Market Pulsas, Zero to Restored, Purely Satisfying, Health Code, Higher Vibes, or 3D Buto Planuotojas.`
}

const Orb = lazy(() => import('./Orb'))

export default function Assistant() {
  const chats = useStore((s) => s.chats)
  const activeChatId = useStore((s) => s.activeChatId)
  const addMessage = useStore((s) => s.addMessage)
  const setActiveChat = useStore((s) => s.setActiveChat)
  const addChat = useStore((s) => s.addChat)
  const renameChat = useStore((s) => s.renameChat)
  const deleteChat = useStore((s) => s.deleteChat)
  const chat = activeChatId ? chats.find((c) => c.id === activeChatId) : null
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [editingChat, setEditingChat] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')

  const projects = useStore((s) => s.projects)

  const send = useCallback(() => {
    if (!input.trim()) return
    let chatId = activeChatId
    if (!chatId) {
      chatId = addChat({ title: input.trim().slice(0, 40), messages: [] })
      setActiveChat(chatId)
    }
    addMessage(chatId, { role: 'user', content: input.trim() })
    setSending(true)
    const userText = input.trim().toLowerCase()
    const related = projects.map((p) => p.name).join(', ')
    const llmReply = simulateLocalLLM(input.trim())
    const reply = `I can help with "${input.trim()}". Your projects include: ${related}. ${llmReply}` + (userText.includes('help') ? ' Try "Create a task for Invest-Agent" or "Show my calendar."' : '')
    setTimeout(() => {
      addMessage(chatId, { role: 'assistant', content: reply })
      setSending(false)
    }, 700)
    setInput('')
  }, [input, activeChatId, addChat, addMessage, projects, setActiveChat])

  const pending = sending

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>AI Assistant</h1>
        <button className="btn-ghost" style={{ padding: 4 }}><Sparkles size={14} /></button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 16, height: '100%', minHeight: 420 }}>
        <div className="card" style={{ padding: 12, overflow: 'auto', height: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 10px' }}>
            <h3 style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>Chats</h3>
            <button className="btn-ghost" style={{ padding: 4 }} onClick={() => { const id = addChat({ title: 'New chat', messages: [] }); setActiveChat(id) }} title="New chat">
              <Plus size={14} />
            </button>
          </div>
          {chats.map((c) => (
            <div key={c.id} style={{ display: 'flex', gap: 4, alignItems: 'center', marginBottom: 6 }}>
              {editingChat === c.id ? (
                <input
                  autoFocus
                  className="input"
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { renameChat(c.id, editingTitle.trim() || c.title); setEditingChat(null) }
                    if (e.key === 'Escape') setEditingChat(null)
                  }}
                  onBlur={() => { renameChat(c.id, editingTitle.trim() || c.title); setEditingChat(null) }}
                  style={{ flex: 1, fontSize: 12 }}
                />
              ) : (
                <button
                  onClick={() => setActiveChat(c.id)}
                  style={{ flex: 1, textAlign: 'left', background: activeChatId === c.id ? 'var(--surface2)' : 'transparent', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', fontSize: 12, color: 'var(--text)' }}
                >
                  {c.title}
                </button>
              )}
              <button className="btn-ghost" style={{ padding: 2 }} onClick={() => { setEditingChat(c.id); setEditingTitle(c.title) }} title="Rename">
                <Pencil size={12} />
              </button>
              <button className="btn-ghost" style={{ padding: 2 }} onClick={() => deleteChat(c.id)} title="Delete">
                <Trash2 size={12} />
              </button>
            </div>
          ))}
          {chats.length === 0 && <div style={{ fontSize: 11, color: 'var(--muted)' }}>No chats yet.</div>}
        </div>
        <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 420 }}>
          <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#1e2642', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Sparkles size={20} color="#4a6cff" /></div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Command Center Assistant</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>Demo mode · local simulation</div>
            </div>
          </div>
          <div style={{ flex: 1, overflow: 'auto', marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
            {(chat?.messages || []).map((m) => (
              <div key={m.id} style={{ display: 'flex', gap: 10, alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{ maxWidth: '75%', padding: '8px 12px', borderRadius: 10, background: m.role === 'user' ? '#2563eb' : 'var(--surface2)', color: m.role === 'user' ? '#fff' : 'var(--text)', fontSize: 12 }}>
                  {m.content}
                </div>
              </div>
            ))}
            {pending && <div style={{ alignSelf: 'flex-start', padding: '8px 12px', fontSize: 12, color: 'var(--muted)', fontStyle: 'italic' }}>Assistant is thinking…</div>}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="input" placeholder="Ask about your projects…" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} disabled={sending} />
            <button className="btn" disabled={sending || !input.trim()} onClick={send}><Send size={14} /></button>
          </div>
          <div style={{ marginTop: 8, fontSize: 11, color: 'var(--muted)' }}>
            Try: "Summarize Invest-Agent progress," "Create a task for Market Pulsas," "What's on my calendar?"
          </div>
        </div>
      </div>

      <div style={{ position: 'fixed', bottom: 28, right: 28, width: 200, height: 200, pointerEvents: 'none' }}>
        <Suspense fallback={<div style={{ width: '100%', height: '100%' }}>Loading 3D orb…</div>}>
          <Orb />
        </Suspense>
      </div>
    </div>
  )
}