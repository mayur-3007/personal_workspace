import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { Zap, LogOut, Home, Plus, MessageSquare, FileText, Upload, BookOpen, ChevronLeft } from 'lucide-react'
import ChatPanel from '../components/chat/ChatPanel'
import DocumentsPanel from '../components/documents/DocumentsPanel'
import ArtifactsPanel from '../components/documents/ArtifactsPanel'
import SessionsSidebar from '../components/chat/SessionsSidebar'

const TABS = [
  { key: 'chat', label: 'Chat', Icon: MessageSquare },
  { key: 'artifacts', label: 'Documents', Icon: FileText },
  { key: 'uploads', label: 'Uploads', Icon: Upload },
]

export default function WorkspacePage() {
  const { envId } = useParams()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()

  const [env, setEnv] = useState(null)
  const [tab, setTab] = useState('chat')
  const [sessions, setSessions] = useState([])
  const [activeSession, setActiveSession] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [artifactToEdit, setArtifactToEdit] = useState(null)

  const loadEnv = useCallback(async () => {
    try {
      const { data } = await api.get(`/environments/${envId}`)
      setEnv(data)
    } catch { navigate('/') }
  }, [envId])

  const loadSessions = useCallback(async () => {
    try {
      const { data } = await api.get(`/sessions/env/${envId}`)
      setSessions(data)
      if (!activeSession && data.length > 0) setActiveSession(data[0])
    } catch {}
  }, [envId])

  useEffect(() => {
    loadEnv()
    loadSessions()
  }, [envId])

  const createSession = async () => {
    try {
      const { data } = await api.post('/sessions/', { environment_id: parseInt(envId), title: 'New Chat' })
      setSessions(s => [data, ...s])
      setActiveSession(data)
      setTab('chat')
    } catch { toast.error('Failed to create session') }
  }

  const handleArtifactEdit = (artifact) => {
    setArtifactToEdit(artifact)
    setTab('chat')
  }

  return (
    <div style={styles.page}>
      {/* Top bar */}
      <header style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text2)', fontSize: 14, textDecoration: 'none' }}>
            <ChevronLeft size={16} /> Environments
          </Link>
          <span style={{ color: 'var(--border2)' }}>|</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Zap size={16} color="var(--accent)" fill="var(--accent)" />
            <span style={{ fontWeight: 600, fontSize: 15 }}>{env?.name || '...'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Tab buttons */}
          {TABS.map(({ key, label, Icon }) => (
            <button
              key={key}
              className="btn btn-ghost btn-sm"
              onClick={() => setTab(key)}
              style={{ color: tab === key ? 'var(--text)' : 'var(--text3)', background: tab === key ? 'var(--bg3)' : 'transparent', gap: 5 }}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
          <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />
          <span style={{ color: 'var(--text2)', fontSize: 13 }}>@{user?.username}</span>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { logout(); navigate('/login') }}><LogOut size={15} /></button>
        </div>
      </header>

      <div style={styles.body}>
        {/* Sessions sidebar (only in chat tab) */}
        {tab === 'chat' && (
          <SessionsSidebar
            sessions={sessions}
            activeSession={activeSession}
            onSelect={(s) => setActiveSession(s)}
            onCreate={createSession}
            onDelete={async (id) => {
              await api.delete(`/sessions/${id}`)
              const remaining = sessions.filter(s => s.id !== id)
              setSessions(remaining)
              if (activeSession?.id === id) setActiveSession(remaining[0] || null)
            }}
          />
        )}

        {/* Main content */}
        <main style={styles.main}>
          {tab === 'chat' && (
            <ChatPanel
              session={activeSession}
              envId={parseInt(envId)}
              onSessionCreated={(s) => { setSessions(p => [s, ...p]); setActiveSession(s) }}
              onRefreshSessions={loadSessions}
              artifactToEdit={artifactToEdit}
              onClearArtifactEdit={() => setArtifactToEdit(null)}
            />
          )}
          {tab === 'artifacts' && (
            <ArtifactsPanel
              envId={parseInt(envId)}
              onEdit={handleArtifactEdit}
            />
          )}
          {tab === 'uploads' && (
            <DocumentsPanel envId={parseInt(envId)} />
          )}
        </main>
      </div>
    </div>
  )
}

const styles = {
  page: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg2)', flexShrink: 0 },
  body: { display: 'flex', flex: 1, overflow: 'hidden' },
  main: { flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' },
}
