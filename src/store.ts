import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

// Polling interval for service health checks (ms)
export const SERVICE_POLL_INTERVAL = 30000 // 30 seconds

export type ProjectId = string
export type Status = 'Active' | 'Rendering' | 'Reviewing' | 'Paused'
export type TaskStatus = 'Todo' | 'In Progress' | 'In Review' | 'Completed'
export type ContentStatus =
  | 'Idea'
  | 'Scripting'
  | 'Assets/AI Gen'
  | 'Editing'
  | 'Ready to Copy'
  | 'Published'
export type Priority = 'High' | 'Medium' | 'Low'
export type Theme = 'light' | 'dark'

export interface HealthMetric {
  id: string
  date: string // YYYY-MM-DD
  steps: number | null
  sleep_hours: number | null
  resting_hr: number | null
  avg_hr: number | null
  stress_score: number | null
  source: 'health_connect' | 'manual' | 'export'
}

export interface Project {
  id: ProjectId
  name: string
  category: string
  accent: string
  status: Status
  progress: number
  goal: string
  notes: string
  driveUrl?: string
  vercelUrl?: string
}

export interface Task {
  id: string
  title: string
  projectId: ProjectId
  status: TaskStatus
  priority: Priority
  dueDate: string | null
}

export interface ContentItem {
  id: string
  brand: string
  title: string
  status: ContentStatus
  body: string
  hashtags: string[]
  blocks: PostBlock[]
}

export interface PostBlock {
  type: 'IG Post' | 'IG Reels' | 'TikTok'
  title: string
  body: string
  hashtags: string[]
}

export interface Automation {
  id: string
  name: string
  service: 'n8n' | 'OpenShorts MCP' | 'FreeLLMAPI' | 'ECC'
  trigger: string
  enabled: boolean
  lastRun: string | null
  logs: string[]
}

export interface LocalService {
  id: 'n8n' | 'OpenShorts MCP' | 'FreeLLMAPI' | 'ECC'
  name: string
  url: string
  online: boolean
  lastHealthCheck?: string
}

export interface CalendarEvent {
  id: string
  projectId: ProjectId
  title: string
  date: string // YYYY-MM-DD
  time: string
  type: 'Upload' | 'Trading Review' | 'Batch Edit' | 'Publish' | 'Review'
}

export interface KnowledgeNote {
  id: string
  title: string
  category: 'Prompts' | 'Brand Rules' | 'SOPs' | 'Trading Notes'
  content: string
  tags: string[]
  pinned: boolean
  projectId?: string
}

export interface AIMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  ts: string
}

export interface Chat {
  id: string
  title: string
  messages: AIMessage[]
}

export interface AppState {
  theme: Theme
  setTheme: (t: Theme) => void
  projects: Project[]
  addProject: (p: Omit<Project, 'id'>) => void
  updateProject: (id: ProjectId, p: Partial<Project>) => void
  deleteProject: (id: ProjectId) => void
  tasks: Task[]
  addTask: (t: Omit<Task, 'id'>) => void
  updateTask: (id: string, t: Partial<Task>) => void
  deleteTask: (id: string) => void
  content: ContentItem[]
  addContent: (c: Omit<ContentItem, 'id'>) => void
  updateContent: (id: string, c: Partial<ContentItem>) => void
  deleteContent: (id: string) => void
  automations: Automation[]
  addAutomation: (a: Omit<Automation, 'id' | 'lastRun' | 'logs'>) => void
  updateAutomation: (id: string, a: Partial<Automation>) => void
  deleteAutomation: (id: string) => void
  runAutomation: (id: string) => void
  services: LocalService[]
  updateService: (id: LocalService['id'], s: Partial<LocalService>) => void
  events: CalendarEvent[]
  addEvent: (e: Omit<CalendarEvent, 'id'>) => void
  updateEvent: (id: string, e: Partial<CalendarEvent>) => void
  deleteEvent: (id: string) => void
  notes: KnowledgeNote[]
  addNote: (n: Omit<KnowledgeNote, 'id'>) => void
  updateNote: (id: string, n: Partial<KnowledgeNote>) => void
  deleteNote: (id: string) => void
  togglePinNote: (id: string) => void
  chats: Chat[]
  activeChatId: string | null
  checkServices: () => void
  addChat: (c: Omit<Chat, 'id'>) => string
  setActiveChat: (id: string | null) => void
  renameChat: (id: string, title: string) => void
  deleteChat: (id: string) => void
  addMessage: (chatId: string, m: Omit<AIMessage, 'id' | 'ts'>) => void
  resetState: () => void
  setSimulated: (id: LocalService['id'], online: boolean) => void
  healthMetrics: HealthMetric[]
  addHealthMetric: (m: Omit<HealthMetric, 'id'>) => void
  importHealthMetrics: (rows: Omit<HealthMetric, 'id'>[]) => { added: number; skipped: number }
  updateHealthMetric: (id: string, m: Partial<HealthMetric>) => void
  deleteHealthMetric: (id: string) => void
  resetHealthMetrics: () => void
}

const SEED_PROJECTS: Project[] = [
  {
    id: 'inv-agent',
    name: 'Invest-Agent',
    category: 'AI & Finance',
    accent: 'emerald',
    status: 'Active',
    progress: 72,
    goal:
      'Autonomous investing/trading research agent: alerts, portfolio monitoring, backtesting logs, API health.',
    notes: 'Focus: risk-check cadence, backtest reliability, broker API uptime.',
    driveUrl: '',
    vercelUrl: 'https://invest-agent-ds-projects-64e9dbc4.vercel.app/',
  },
  {
    id: 'market-pulsas',
    name: 'Investicijų pulsas / Market Pulsas',
    category: 'Media & Finance',
    accent: 'cyan',
    status: 'Rendering',
    progress: 55,
    goal:
      'Daily/weekly market pulse summaries, macro news curation, newsletter/social distribution pipeline.',
    notes: 'Curating macro news; distribution pipeline in build.',
    driveUrl: 'https://docs.google.com/spreadsheets/d/1VvOXWMrbsXsEs0VeF5HCJi_iAh7_2FH6u7gcnnmyyJk/edit?usp=drive_link',
  },
  {
    id: 'zero-to-restored',
    name: 'Zero to Restored',
    category: 'YouTube / Content',
    accent: 'amber',
    status: 'Active',
    progress: 40,
    goal:
      'Restoration video production pipeline (sourcing, filming, editing, thumbnail, publishing, Shorts cutdowns).',
    notes: 'Current episode in post-production; Shorts cutdown pending.',
    driveUrl: 'https://docs.google.com/spreadsheets/d/16V8CPjwdBQ-uMi1wSqGOYfdZmih153oJA3Iza4lUOc4/edit?usp=drive_link',
  },
  {
    id: 'purely-satisfying',
    name: 'Purely Satisfying',
    category: 'Short-Form Video',
    accent: 'pink',
    status: 'Reviewing',
    progress: 85,
    goal:
      'High-retention visual Shorts/Reels/TikTok pipeline, batch generation, hook testing, posting schedule.',
    notes: 'Batch generation complete; hook tests under review.',
    driveUrl: 'https://docs.google.com/spreadsheets/d/1vv4iXGaQK09i-elUESM9mO6DmAjYV0ia7i9CD_TYrM4/edit?usp=drive_link',
  },
  {
    id: 'health-code',
    name: 'Health Code',
    category: 'Brand & AI Visuals',
    accent: 'teal',
    status: 'Active',
    progress: 60,
    goal:
      'Health/wellness content & AI visual pipeline (prompts, visual assets, carousels, scripts, fact-checking).',
    notes: 'Fact-checking pass in progress before publishing.',
    driveUrl: 'https://docs.google.com/spreadsheets/d/1lVl8-Cgt_lsklYvqjOWlNyeq2pLSwnYMsD5mUvs3LzE/edit?usp=drive_link',
  },
  {
    id: 'higher-vibes',
    name: 'Higher Vibes',
    category: 'Social Brand',
    accent: 'violet',
    status: 'Active',
    progress: 50,
    goal:
      'Instagram & TikTok mindset/growth brand with built-in Ready-to-Copy post generator/library.',
    notes: 'Copy blocks live; growing post library.',
    driveUrl: 'https://docs.google.com/spreadsheets/d/1SXBXAAs5oie0U9x0zDq2I6irrEEan7T6CUEMOqWx81Y/edit?usp=drive_link',
  },
  {
    id: '3d-buto-planuotojas',
    name: '3D Buto Planuotojas',
    category: '3D Orbit Tool',
    accent: 'blue',
    status: 'Active',
    progress: 60,
    goal:
      'Standalone Vite + React Three Fiber app with a 3D orbit button and rotating orb visual — projects like Health Code and Higher Vibes grow into this interactive 3D tool.',
    notes: 'Standalone project at ~/Projects/3d-buto-planuotojas. Deployed to Vercel.',
    vercelUrl: 'https://djdvex.github.io/3d-model-kvartyra/index.html',
  },
]

const SEED_TASKS: Task[] = [
  { id: 't1', title: 'Backtest Q4 risk model', projectId: 'inv-agent', status: 'In Progress', priority: 'High', dueDate: null },
  { id: 't2', title: 'Broker API health check', projectId: 'inv-agent', status: 'Todo', priority: 'Medium', dueDate: null },
  { id: 't3', title: 'Draft weekly macro summary', projectId: 'market-pulsas', status: 'Todo', priority: 'High', dueDate: null },
  { id: 't4', title: 'Curate macro news sources', projectId: 'market-pulsas', status: 'Todo', priority: 'Medium', dueDate: null },
  { id: 't5', title: 'Source restoration vehicle', projectId: 'zero-to-restored', status: 'Completed', priority: 'High', dueDate: null },
  { id: 't6', title: 'Film restoration walkthrough', projectId: 'zero-to-restored', status: 'In Progress', priority: 'High', dueDate: null },
  { id: 't7', title: 'Edit episode 3', projectId: 'zero-to-restored', status: 'Todo', priority: 'Medium', dueDate: null },
  { id: 't8', title: 'Batch generate Shorts cutdowns', projectId: 'purely-satisfying', status: 'In Review', priority: 'Medium', dueDate: null },
  { id: 't9', title: 'Hook A/B test', projectId: 'purely-satisfying', status: 'Todo', priority: 'Low', dueDate: null },
  { id: 't10', title: 'AI visual asset batch', projectId: 'health-code', status: 'In Progress', priority: 'Medium', dueDate: null },
  { id: 't11', title: 'Fact-check wellness scripts', projectId: 'health-code', status: 'Todo', priority: 'High', dueDate: null },
  { id: 't12', title: 'Draft 3 Higher Vibes IG posts', projectId: 'higher-vibes', status: 'Todo', priority: 'Medium', dueDate: null },
  { id: 't13', title: 'Draft 3 Higher Vibes TikTok posts', projectId: 'higher-vibes', status: 'Todo', priority: 'Medium', dueDate: null },
]

const SEED_CONTENT: ContentItem[] = [
  {
    id: 'c1',
    brand: 'Higher Vibes',
    title: 'Morning mindset post',
    status: 'Ready to Copy',
    body: '',
    hashtags: [],
    blocks: [
      {
        type: 'IG Post',
        title: 'Start your week with intention',
        body:
          'Your energy sets the tone before the day even begins. Protect it fiercely. 🌿\n\nDrop a 🌅 if you\'re choosing peace today.',
        hashtags: ['#mindset', '#morning', '#peace', '#energy', '#growth', '#intentional'],
      },
      {
        type: 'IG Reels',
        title: 'Morning mindset shift',
        body:
          'POV: you chose peace over pressure this morning.\n\nSmall shift, big ripple. \n\nSave for when you need a reset.',
        hashtags: ['#mindset', '#reels', '#morningroutine', '#peace', '#growth', '#vibes'],
      },
      {
        type: 'TikTok',
        title: 'Protect your energy',
        body:
          'your energy sets the tone before the day even begins 🌿\nprotect it fiercely.\n\n#mindset #peace #fyp #morning #energy #vibes',
        hashtags: ['#mindset', '#peace', '#fyp', '#morning', '#energy', '#vibes'],
      },
    ],
  },
  {
    id: 'c2',
    brand: 'Health Code',
    title: 'Hydration carousel',
    status: 'Editing',
    body: '',
    hashtags: [],
    blocks: [],
  },
  {
    id: 'c3',
    brand: 'Purely Satisfying',
    title: 'Satisfying pour batch',
    status: 'Published',
    body: '',
    hashtags: [],
    blocks: [],
  },
  {
    id: 'c4',
    brand: 'Market Pulsas',
    title: 'Weekly macro digest',
    status: 'Scripting',
    body: '',
    hashtags: [],
    blocks: [],
  },
  {
    id: 'c5',
    brand: 'Zero to Restored',
    title: 'Episode 3 teaser',
    status: 'Assets/AI Gen',
    body: '',
    hashtags: [],
    blocks: [],
  },
]

const SEED_AUTOMATIONS: Automation[] = [
  {
    id: 'a1',
    name: 'Market Pulsas daily digest',
    service: 'n8n',
    trigger: 'Daily 08:00',
    enabled: true,
    lastRun: null,
    logs: [],
  },
  {
    id: 'a2',
    name: 'Zero to Restored auto-clip',
    service: 'OpenShorts MCP',
    trigger: 'On video upload',
    enabled: true,
    lastRun: null,
    logs: [],
  },
  {
    id: 'a3',
    name: 'Health Code AI visual batch',
    service: 'FreeLLMAPI',
    trigger: 'Weekly Monday',
    enabled: false,
    lastRun: null,
    logs: [],
  },
  {
    id: 'a4',
    name: 'Higher Vibes hashtag pack',
    service: 'ECC',
    trigger: 'Manual',
    enabled: true,
    lastRun: null,
    logs: [],
  },
]

const SEED_SERVICES: LocalService[] = [
  { id: 'n8n', name: 'n8n', url: 'http://localhost:5678', online: false },
  { id: 'OpenShorts MCP', name: 'OpenShorts MCP', url: 'http://localhost:8000/mcp', online: true },
  { id: 'FreeLLMAPI', name: 'FreeLLMAPI', url: 'http://localhost:3001', online: true },
  { id: 'ECC', name: 'ECC / Claude Code', url: 'local', online: false },
]

const SEED_EVENTS: CalendarEvent[] = [
  { id: 'e1', projectId: 'inv-agent', title: 'Broker API health review', date: new Date().toISOString().slice(0, 10), time: '09:00', type: 'Trading Review' },
  { id: 'e2', projectId: 'market-pulsas', title: 'Weekly macro digest publish', date: new Date().toISOString().slice(0, 10), time: '10:00', type: 'Publish' },
  { id: 'e3', projectId: 'zero-to-restored', title: 'Episode 3 edit review', date: new Date().toISOString().slice(0, 10), time: '14:00', type: 'Review' },
]

const SEED_NOTES: KnowledgeNote[] = [
  {
    id: 'n1',
    title: 'Higher Vibes copy style',
    category: 'Brand Rules',
    content: 'Keep copy short, punchy, mindset-focused. 6-7 hashtags max. One emoji max per block.',
    tags: ['copy', 'style'],
    pinned: true,
    projectId: 'higher-vibes',
  },
  {
    id: 'n2',
    title: 'Invest-Agent risk thresholds',
    category: 'Trading Notes',
    content: 'Max position 5% per trade. Stop loss at 2%. Daily drawdown limit 6%.',
    tags: ['risk', 'trading'],
    pinned: true,
    projectId: 'inv-agent',
  },
  {
    id: 'n3',
    title: 'Broker API & Health Check Routine',
    category: 'SOPs',
    content: 'Automated daily ping check for Alapaca and Interactive Brokers API. Ensure WebSocket reconnect log is clean.',
    tags: ['api', 'broker'],
    pinned: false,
    projectId: 'inv-agent',
  },
  {
    id: 'n4',
    title: 'Macro Curation & News Sources',
    category: 'SOPs',
    content: 'Aggregate Bloomberg, ECB press releases, and Fed Watch tool data into 3 daily summary bullet points.',
    tags: ['macro', 'curation'],
    pinned: true,
    projectId: 'market-pulsas',
  },
  {
    id: 'n5',
    title: 'Restoration Video Editing SOP',
    category: 'SOPs',
    content: 'Video sequence: 0-10s before/after reveal, 10s-3m teardown, 3m-8m restoration/cleaning, 8m-10m final polish.',
    tags: ['editing', 'youtube'],
    pinned: true,
    projectId: 'zero-to-restored',
  },
  {
    id: 'n6',
    title: 'Shorts Hook & Rhythm Rules',
    category: 'Prompts',
    content: 'ASMR visual rhythm must sync with ambient sound. First 1.5 seconds must feature a dramatic motion hook.',
    tags: ['hooks', 'tiktok'],
    pinned: true,
    projectId: 'purely-satisfying',
  },
  {
    id: 'n7',
    title: 'Fact-Checking & PubMed Sources',
    category: 'SOPs',
    content: 'All health claims must reference PubMed/NIH research. Include study DOI on final carousel slide.',
    tags: ['factcheck', 'science'],
    pinned: true,
    projectId: 'health-code',
  },
]

const SEED_CHATS: Chat[] = [
  {
    id: 'chat1',
    title: 'Project planning',
    messages: [
      { id: 'm1', role: 'assistant', content: 'Hi! I\'m your Command Center assistant. Ask me about any of your 7 projects — Invest-Agent, Market Pulsas, Zero to Restored, Purely Satisfying, Health Code, Higher Vibes, or 3D Buto Planuotojas.', ts: new Date().toISOString() },
    ],
  },
]

const LEGACY_DEMO_HEALTH: HealthMetric[] = [
  { id: 'h1', date: new Date(Date.now() - 6 * 86400_000).toISOString().slice(0, 10), steps: 8420, sleep_hours: 7.3, resting_hr: 62, avg_hr: 71, stress_score: 45, source: 'health_connect' },
  { id: 'h2', date: new Date(Date.now() - 5 * 86400_000).toISOString().slice(0, 10), steps: 3210, sleep_hours: 6.8, resting_hr: 68, avg_hr: 78, stress_score: 62, source: 'health_connect' },
  { id: 'h3', date: new Date(Date.now() - 4 * 86400_000).toISOString().slice(0, 10), steps: 11500, sleep_hours: 8.1, resting_hr: 58, avg_hr: 65, stress_score: 30, source: 'health_connect' },
  { id: 'h4', date: new Date(Date.now() - 3 * 86400_000).toISOString().slice(0, 10), steps: 5600, sleep_hours: 5.9, resting_hr: 70, avg_hr: 75, stress_score: 55, source: 'health_connect' },
  { id: 'h5', date: new Date(Date.now() - 2 * 86400_000).toISOString().slice(0, 10), steps: 9800, sleep_hours: 7.6, resting_hr: 61, avg_hr: 68, stress_score: 38, source: 'health_connect' },
  { id: 'h6', date: new Date(Date.now() - 1 * 86400_000).toISOString().slice(0, 10), steps: 2100, sleep_hours: 4.2, resting_hr: 73, avg_hr: 80, stress_score: 70, source: 'health_connect' },
  { id: 'h7', date: new Date().toISOString().slice(0, 10), steps: 6700, sleep_hours: 6.5, resting_hr: 64, avg_hr: 70, stress_score: 50, source: 'health_connect' },
]

const SEED_STATE: Partial<AppState> = {
  theme: 'dark',
  projects: SEED_PROJECTS,
  tasks: SEED_TASKS,
  content: SEED_CONTENT,
  automations: SEED_AUTOMATIONS,
  services: SEED_SERVICES,
  events: SEED_EVENTS,
  notes: SEED_NOTES,
  chats: SEED_CHATS,
  activeChatId: 'chat1',
  healthMetrics: [],
  checkServices: () => {},
}

function nextId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export const useStore = create<AppState>()(
  persist<AppState>(
    (set) => ({
      ...SEED_STATE as any,
      setTheme: (t) => {
        set({ theme: t })
        if (typeof document !== 'undefined') {
          const html = document.documentElement
          t === 'light' ? html.classList.add('light') : html.classList.remove('light')
        }
      },
      addProject: (p) => set((s) => ({ projects: [...s.projects, { ...p, id: nextId() }] })),
      updateProject: (id, p) =>
        set((s) => ({ projects: s.projects.map((x) => (x.id === id ? { ...x, ...p } : x)) })),
      deleteProject: (id) =>
        set((s) => ({ projects: s.projects.filter((x) => x.id !== id) })),
      addTask: (t) => set((s) => ({ tasks: [...s.tasks, { ...t, id: nextId() }] })),
      updateTask: (id, t) =>
        set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, ...t } : x)) })),
      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((x) => x.id !== id) })),
      moveTask: (id: string, status: TaskStatus) =>
        set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, status } : x)) })),
      addContent: (c) => set((s) => ({ content: [...s.content, { ...c, id: nextId() }] })),
      updateContent: (id, c) =>
        set((s) => ({ content: s.content.map((x) => (x.id === id ? { ...x, ...c } : x)) })),
      deleteContent: (id) => set((s) => ({ content: s.content.filter((x) => x.id !== id) })),
      addAutomation: (a) =>
        set((s) => ({ automations: [...s.automations, { ...a, id: nextId(), lastRun: null, logs: [] }] })),
      updateAutomation: (id, a) =>
        set((s) => ({ automations: s.automations.map((x) => (x.id === id ? { ...x, ...a } : x)) })),
      deleteAutomation: (id) => set((s) => ({ automations: s.automations.filter((x) => x.id !== id) })),
      runAutomation: (id) =>
        set((s) => {
          const a = s.automations.find((x) => x.id === id)
          if (!a) return s
          const now = new Date().toISOString()
          const log = `[${new Date().toLocaleTimeString()}] Simulated run of "${a.name}" via ${a.service} — completed (demo mode).`
          return {
            automations: s.automations.map((x) =>
              x.id === id ? { ...x, lastRun: now, logs: [...x.logs, log] } : x
            ),
          }
        }),
      services: SEED_SERVICES,
      updateService: (id, s) =>
        set((st) => ({ services: st.services.map((x) => (x.id === id ? { ...x, ...s } : x)) })),
      setSimulated: (id, online) =>
        set((st) => ({ services: st.services.map((x) => (x.id === id ? { ...x, online } : x)) })),
      checkServices: () => set((st) => {
        const now = new Date().toISOString()
        const newServices = st.services.map((srv) => {
          // Simulate health check - mark n8n and ECC as offline locally,
          // OpenShorts MCP and FreeLLMAPI as online (can be replaced with real fetch)
          const simulated = {
            n8n: false,
            'OpenShorts MCP': true,
            'FreeLLMAPI': true,
            ECC: false,
          }[srv.id] ?? srv.online
          return { ...srv, online: simulated, lastHealthCheck: now }
        })
        return { services: newServices }
      }),
      addEvent: (e) => set((s) => ({ events: [...s.events, { ...e, id: nextId() }] })),
      updateEvent: (id, e) =>
        set((s) => ({ events: s.events.map((x) => (x.id === id ? { ...x, ...e } : x)) })),
      deleteEvent: (id) => set((s) => ({ events: s.events.filter((x) => x.id !== id) })),
      addNote: (n) => set((s) => ({ notes: [...s.notes, { ...n, id: nextId() }] })),
      updateNote: (id, n) =>
        set((s) => ({ notes: s.notes.map((x) => (x.id === id ? { ...x, ...n } : x)) })),
      deleteNote: (id) => set((s) => ({ notes: s.notes.filter((x) => x.id !== id) })),
      togglePinNote: (id: string) =>
        set((s) => ({ notes: s.notes.map((x) => (x.id === id ? { ...x, pinned: !x.pinned } : x)) })),
      addChat: (c: Omit<Chat, 'id'>) => {
        const id = nextId()
        set((s) => ({ chats: [...s.chats, { ...c, id }] }))
        return id
      },
      setActiveChat: (id: string | null) => set({ activeChatId: id }),
      resetState: () => set(SEED_STATE as AppState),
      renameChat: (id, title) =>
        set((s) => ({ chats: s.chats.map((x) => (x.id === id ? { ...x, title } : x)) })),
      deleteChat: (id) =>
        set((s) => ({ chats: s.chats.filter((x) => x.id !== id), activeChatId: s.activeChatId === id ? null : s.activeChatId })),
      addMessage: (chatId, m) =>
        set((s) => ({
          chats: s.chats.map((c) =>
            c.id === chatId
              ? {
                  ...c,
                  messages: [...c.messages, { ...m, id: nextId(), ts: new Date().toISOString() }],
                }
              : c
          ),
        })),
      addHealthMetric: (m) => set((s) => ({ healthMetrics: [...s.healthMetrics, { ...m, id: nextId() }] })),
      importHealthMetrics: (rows) => {
        let added = 0, skipped = 0
        set((s) => {
          const pending = [...s.healthMetrics]
          const byDate = new Map<string, HealthMetric[]>()
          for (const m of pending) byDate.set(m.date, [...(byDate.get(m.date) ?? []), m])
          for (const m of rows) {
            const existing = byDate.get(m.date) ?? []
            const identical = (x: HealthMetric) => x.source === m.source &&
              x.steps === m.steps && x.sleep_hours === m.sleep_hours &&
              x.resting_hr === m.resting_hr && x.avg_hr === m.avg_hr &&
              x.stress_score === m.stress_score
            if (existing.some((x) => !identical(x))) throw new Error('Conflicting metrics for ' + m.date + '; no records imported')
            if (existing.length) { skipped++; continue }
            const entry = { ...m, id: nextId() }
            pending.push(entry)
            byDate.set(m.date, [entry])
            added++
          }
          return added ? { healthMetrics: pending } : s
        })
        return { added, skipped }
      },
      updateHealthMetric: (id, m) =>
        set((s) => ({ healthMetrics: s.healthMetrics.map((x) => (x.id === id ? { ...x, ...m } : x)) })),
      deleteHealthMetric: (id) => set((s) => ({ healthMetrics: s.healthMetrics.filter((x) => x.id !== id) })),
      resetHealthMetrics: () => set({ healthMetrics: [] }),
    }),
    {
      name: 'cc-storage',
      storage: createJSONStorage(() => globalThis.localStorage),
      version: 8,
      migrate: (persistedState: any) => {
        const state = { ...persistedState }
        // Backfill projectId on notes persisted before version 3
        const seedById: Record<string, string> = {}
        for (const n of SEED_NOTES) seedById[n.id] = n.projectId ?? ''
        const notes = (persistedState.notes ?? []).map((n: any) => {
          if (n.projectId) return n
          return { ...n, projectId: seedById[n.id] || undefined }
        })
        state.notes = notes
        // Backfill driveUrl on projects persisted before version 4
        const seedDriveById: Record<string, string> = {}
        for (const p of SEED_PROJECTS) seedDriveById[p.id] = p.driveUrl ?? ''
        state.projects = (persistedState.projects ?? []).map((p: any) => {
          if (p.driveUrl) return p
          return { ...p, driveUrl: seedDriveById[p.id] || undefined }
        })
        // Backfill vercelUrl on projects persisted before version 5
        const seedVercelById: Record<string, string> = {}
        for (const p of SEED_PROJECTS) seedVercelById[p.id] = p.vercelUrl ?? ''
        state.projects = (persistedState.projects ?? []).map((p: any) => {
          if (p.vercelUrl) return p
          return { ...p, vercelUrl: seedVercelById[p.id] || undefined }
        })
        // Backfill any seed projects missing from persisted state (version 6)
        const persistedIds = new Set((state.projects ?? []).map((p: any) => p.id))
        const missing = SEED_PROJECTS.filter((p) => !persistedIds.has(p.id))
        if (missing.length) state.projects = [...(state.projects ?? []), ...missing]
        // Force-correct 3D project fields for anyone who persisted the old (wrong) data
        state.projects = (state.projects ?? []).map((p: any) => {
          if (p.id !== '3d-buto-planuotojas') return p
          const { driveUrl: _dropped, ...rest } = p
          return { ...rest, vercelUrl: 'https://djdvex.github.io/3d-model-kvartyra/index.html' }
        })
        // Remove only legacy demo records matching the original seed values.
        const demoById = new Map(LEGACY_DEMO_HEALTH.map((m) => [m.id, m]))
        state.healthMetrics = (Array.isArray(state.healthMetrics) ? state.healthMetrics : []).filter((m: HealthMetric) => {
          const demo = demoById.get(m.id)
          return !demo || m.source !== demo.source ||
            m.steps !== demo.steps || m.sleep_hours !== demo.sleep_hours ||
            m.resting_hr !== demo.resting_hr || m.avg_hr !== demo.avg_hr ||
            m.stress_score !== demo.stress_score
        })
        return state
      },
    } as any
  )
)