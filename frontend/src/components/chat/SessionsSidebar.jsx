import { useState } from 'react'
import { Plus, MessageSquare, Trash2, ChevronRight } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

export default function SessionsSidebar({ sessions, activeSession, onSelect, onCreate, onDelete }) {
  const [deleting, setDeleting] = useState(null)

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    if (!confirm('Delete this chat session?')) return
    setDeleting(id)
    try { await onDelete(id); toast.success('Session deleted') }
    catch { toast.error('Failed to delete') }
    finally { setDeleting(null) }
  }

  return (
    <aside style={styles.sidebar}>
      <div style={styles.top}>
        <span style={styles.label}>Chats</span>
        <button className="btn btn-primary btn-sm btn-icon" onClick={onCreate} title="New chat"><Plus size={14} /></button>
      </div>

      <div style={styles.list}>
        {sessions.length === 0 && (
          <div style={styles.empty}>
            <MessageSquare size={24} color="var(--text3)" strokeWidth={1} />
            <span style={{ color: 'var(--text3)', fontSize: 12, marginTop: 6 }}>No chats yet</span>
          </div>
        )}
        {sessions.map(s => (
          <div
            key={s.id}
            style={{
              ...styles.item,
              background: activeSession?.id === s.id ? 'var(--bg4)' : 'transparent',
              borderColor: activeSession?.id === s.id ? 'var(--border2)' : 'transparent',
            }}
            onClick={() => onSelect(s)}
          >
            <MessageSquare size={13} color={activeSession?.id === s.id ? 'var(--accent2)' : 'var(--text3)'} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={styles.sessionTitle}>{s.title || 'New Chat'}</div>
              <div style={styles.sessionTime}>
                {formatDistanceToNow(new Date(s.updated_at), { addSuffix: true })}
              </div>
            </div>
            <button
              className="btn btn-ghost btn-icon"
              style={{ opacity: 0, padding: 4, transition: 'opacity 0.15s' }}
              onClick={e => handleDelete(e, s.id)}
              disabled={deleting === s.id}
              onMouseEnter={e => e.currentTarget.style.opacity = '1'}
              onMouseLeave={e => e.currentTarget.style.opacity = '0'}
            >
              <Trash2 size={12} color="var(--red)" />
            </button>
          </div>
        ))}
      </div>
    </aside>
  )
}

const styles = {
  sidebar: { width: 220, borderRight: '1px solid var(--border)', background: 'var(--bg2)', display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden' },
  top: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 14px 10px' },
  label: { fontSize: 12, fontWeight: 600, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em' },
  list: { flex: 1, overflowY: 'auto', padding: '4px 8px 8px' },
  item: { display: 'flex', alignItems: 'flex-start', gap: 8, padding: '9px 8px', borderRadius: 8, cursor: 'pointer', border: '1px solid transparent', transition: 'background 0.12s', marginBottom: 2 },
  sessionTitle: { fontSize: 13, fontWeight: 500, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  sessionTime: { fontSize: 11, color: 'var(--text3)', marginTop: 2 },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '32px 0' },
}
