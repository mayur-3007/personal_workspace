import { useState, useEffect, useRef, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import { Send, Bot, User, FileText, Sparkles, Zap, MessageSquare } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const QUICK_PROMPTS = [
  { label: '📋 Generate MOM', prompt: 'Generate a Minutes of Meeting (MOM) document from the uploaded files and our conversation.' },
  { label: '📝 Generate Notes', prompt: 'Generate structured notes from our discussion and any uploaded documents.' },
  { label: '⚠️ Risks & Blockers', prompt: 'Generate a Risks & Blockers document based on the context provided.' },
  { label: '📄 Meeting Summary', prompt: 'Generate a concise meeting summary from the uploaded documents.' },
]

export default function ChatPanel({ session, envId, onSessionCreated, onRefreshSessions, artifactToEdit, onClearArtifactEdit }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeArtifactId, setActiveArtifactId] = useState(null)
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    if (session) {
      setMessages(session.messages || [])
      setActiveArtifactId(null)
    }
  }, [session?.id])

  useEffect(() => {
    if (artifactToEdit) {
      setActiveArtifactId(artifactToEdit.id)
      setInput(`Please update the ${artifactToEdit.artifact_type.toUpperCase()} document: `)
      textareaRef.current?.focus()
    }
  }, [artifactToEdit])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const sendMessage = async (text = input.trim()) => {
    if (!text || loading) return
    if (!session) {
      toast.error('Select or create a chat session first')
      return
    }

    const userMsg = { role: 'user', content: text }
    setMessages(m => [...m, userMsg])
    setInput('')
    if (artifactToEdit) onClearArtifactEdit()
    setLoading(true)

    try {
      const { data } = await api.post(`/sessions/${session.id}/chat`, {
        content: text,
        artifact_id: activeArtifactId || null,
      })
      const assistantMsg = { role: 'assistant', content: data.assistant_message }
      setMessages(m => [...m, assistantMsg])
      if (data.artifact) {
        setActiveArtifactId(data.artifact.id)
        toast.success(`✨ ${data.artifact.artifact_type.toUpperCase()} saved to Documents`)
      }
      onRefreshSessions()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to get response')
      setMessages(m => m.slice(0, -1))
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  if (!session) {
    return (
      <div style={styles.empty}>
        <div style={styles.emptyInner}>
          <div style={styles.emptyIcon}><Zap size={32} color="var(--accent)" fill="var(--accent)" /></div>
          <h2 style={styles.emptyH}>EnvFlow AI</h2>
          <p style={styles.emptySub}>Create a new chat or select an existing one to start</p>
          <div style={styles.quickGrid}>
            {QUICK_PROMPTS.map(q => (
              <div key={q.label} style={styles.quickCard}>
                <span style={{ fontSize: 13 }}>{q.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.panel}>
      {/* Messages */}
      <div style={styles.messages}>
        {messages.length === 0 && (
          <div style={styles.welcome}>
            <Bot size={28} color="var(--accent)" />
            <h3 style={{ fontWeight: 600, marginBottom: 8 }}>How can I help?</h3>
            <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 20 }}>
              Upload documents to give me context, then ask me to generate MOMs, Notes, Risks, or anything else.
            </p>
            <div style={styles.quickGrid}>
              {QUICK_PROMPTS.map(q => (
                <button key={q.label} className="btn btn-ghost btn-sm" style={styles.quickBtn} onClick={() => sendMessage(q.prompt)}>
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} style={{ ...styles.msgRow, flexDirection: msg.role === 'user' ? 'row-reverse' : 'row' }} className="fade-in">
            <div style={{ ...styles.avatar, background: msg.role === 'user' ? 'var(--accent)' : 'var(--bg4)' }}>
              {msg.role === 'user' ? <User size={14} color="#fff" /> : <Bot size={14} color="var(--accent2)" />}
            </div>
            <div style={{ ...styles.bubble, background: msg.role === 'user' ? 'var(--accent)' : 'var(--bg3)', maxWidth: '75%', color: msg.role === 'user' ? '#fff' : 'var(--text)' }}>
              {msg.role === 'assistant' ? (
                <div className="md-body" style={{ fontSize: 14 }}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                <span style={{ fontSize: 14, lineHeight: 1.6 }}>{msg.content}</span>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ ...styles.msgRow }} className="fade-in">
            <div style={{ ...styles.avatar, background: 'var(--bg4)' }}><Bot size={14} color="var(--accent2)" /></div>
            <div style={{ ...styles.bubble, background: 'var(--bg3)' }}>
              <div style={styles.typing}>
                {[0, 1, 2].map(i => <span key={i} style={{ ...styles.dot, animationDelay: `${i * 0.15}s` }} />)}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Artifact context banner */}
      {activeArtifactId && (
        <div style={styles.banner}>
          <FileText size={13} color="var(--accent2)" />
          <span style={{ fontSize: 13, color: 'var(--accent2)' }}>
            Editing document #{activeArtifactId} — your next message will update it
          </span>
          <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto', fontSize: 12 }} onClick={() => { setActiveArtifactId(null); onClearArtifactEdit() }}>
            Clear
          </button>
        </div>
      )}

      {/* Input */}
      <div style={styles.inputArea}>
        <div style={styles.inputRow}>
          <textarea
            ref={textareaRef}
            className="input"
            style={{ flex: 1, resize: 'none', minHeight: 44, maxHeight: 160, padding: '11px 14px', fontFamily: 'var(--font)', lineHeight: 1.5 }}
            placeholder="Ask anything, generate a MOM, notes, or risks… (Enter to send, Shift+Enter for newline)"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />
          <button
            className="btn btn-primary btn-icon"
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            style={{ alignSelf: 'flex-end', width: 44, height: 44 }}
          >
            <Send size={16} />
          </button>
        </div>
        <div style={styles.quickRow}>
          {QUICK_PROMPTS.map(q => (
            <button key={q.label} className="btn btn-ghost btn-sm" style={{ fontSize: 12, padding: '4px 10px' }} onClick={() => sendMessage(q.prompt)}>
              {q.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

const styles = {
  panel: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', height: '100%' },
  messages: { flex: 1, overflowY: 'auto', padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 16 },
  msgRow: { display: 'flex', gap: 10, alignItems: 'flex-start' },
  avatar: { width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 },
  bubble: { padding: '10px 14px', borderRadius: 14, lineHeight: 1.6, wordBreak: 'break-word' },
  typing: { display: 'flex', gap: 5, padding: '4px 0' },
  dot: { width: 7, height: 7, borderRadius: '50%', background: 'var(--text3)', animation: 'pulse 1.2s ease-in-out infinite', display: 'inline-block' },
  banner: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 20px', background: 'rgba(91,115,255,0.08)', borderTop: '1px solid rgba(91,115,255,0.2)', borderBottom: '1px solid var(--border)' },
  inputArea: { padding: '12px 20px 16px', borderTop: '1px solid var(--border)', background: 'var(--bg2)', flexShrink: 0 },
  inputRow: { display: 'flex', gap: 8, alignItems: 'flex-end' },
  quickRow: { display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  welcome: { display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '60px 32px' },
  quickGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, width: '100%', maxWidth: 400 },
  quickBtn: { background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', fontSize: 13 },
  empty: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  emptyInner: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, maxWidth: 400 },
  emptyIcon: { width: 60, height: 60, borderRadius: 16, background: 'var(--accent-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyH: { fontSize: 22, fontWeight: 700, letterSpacing: '-0.5px' },
  emptySub: { color: 'var(--text2)', fontSize: 14, textAlign: 'center', marginBottom: 8 },
  quickCard: { background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', textAlign: 'center' },
}
