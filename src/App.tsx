import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'
import Layout from './components/layout/Layout'
import Overview from './pages/Overview'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import ContentStudio from './pages/ContentStudio'
import Tasks from './pages/Tasks'
import Automations from './pages/Automations'
import CalendarPage from './pages/Calendar'
import Knowledge from './pages/Knowledge'
import Assistant from './pages/Assistant'
import Settings from './pages/Settings'
import Health from './pages/Health'
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/overview" replace />} />
          <Route path="overview" element={<Overview />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:id" element={<ProjectDetail />} />
          <Route path="content" element={<ContentStudio />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="automations" element={<Automations />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="knowledge" element={<Knowledge />} />
          <Route path="assistant" element={<Assistant />} />
          <Route path="settings" element={<Settings />} />
          <Route path="health" element={<Health />} />
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
