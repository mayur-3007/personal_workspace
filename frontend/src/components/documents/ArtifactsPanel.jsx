import { useState, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import {
  FileText, Edit2, Download, Clock, Trash2, ChevronDown, ChevronUp,
  RotateCcw, Save, X, Filter
} from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'

const TYPE_LABELS = { mom: 'MOM', notes: 'Notes', risks: 'Risks', summary: 'Summary', custom: 'Custom' }
const TYPES = ['all', 'mom', 'notes', 'risks', 'summary', 'custom']

export default function ArtifactsPanel({ envId, onEdit }) {
  const [artifacts, setArtifacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [expandedId, setExpandedId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editContent, setEditContent] = useState('')
  const [editTitle, setEditTitle] = useState('')
  const [saving, setSaving] = useState(false)
  const [historyId, setHistoryId] = useState(null)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [exporting, setExporting] = useState(null)

  useEffect(() => { fetchArtifacts() }, [envId, filter])

  const fetchArtifacts = async () => {
    setLoading(true)
    try {
      const params = filter !== 'all' ? `?artifact_type=${filter}` : ''
      const { data } = await api.get(`/artifacts/env/${envId}${params}`)
      setArtifacts(data)
    } catch { toast.error('Failed to load documents') }
    finally { setLoading(false) }
  }

  const startEdit = (a) => {
    setEditingId(a.id)
    setEditContent(a.content_md)
    setEditTitle(a.title)
    setExpandedId(a.id)
  }

  const saveEdit = async (id) => {
    setSaving(true)
    try {
      const { data } = await api.patch(`/artifacts/${id}`, { title: editTitle, content_md: editContent, note: 'Manual edit in UI' })
      setArtifacts(prev => prev.map(a => a.id === id ? data : a))
      setEditingId(null)
      toast.success('Document saved (v' + data.version + ')')
    } catch { toast.error('Failed to save') }
    finally { setSaving(false) }
  }

  const loadHistory = async (id) => {
    if (historyId === id) { setHistoryId(null); return }
    setHistoryId(id)
    setHistoryLoading(true)
    try {
      const { data } = await api.get(`/artifacts/${id}/history`)
      setHistory(data.history || [])
    } catch { toast.error('Failed to load history') }
    finally { setHistoryLoading(false) }
  }

  const restoreVersion = async (artifactId, version) => {
    if (!confirm(`Restore to version ${version}?`)) return
    try {
      const { data } = await api.post(`/artifacts/${artifactId}/restore/${version}`)
      setArtifacts(prev => prev.map(a => a.id === artifactId ? data : a))
      setHistoryId(null)
      toast.success(`Restored to v${version}`)
    } catch { toast.error('Restore failed') }
  }

  const exportArtifact = async (id, fmt) => {
    setExporting(`${id}-${fmt}`)
    try {
      const response = await api.get(`/artifacts/${id}/export/${fmt}`, { responseType: 'blob' })
      const url = URL.createObjectURL(response.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `document.${fmt}`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Downloaded as .${fmt}`)
    } catch { toast.error('Export failed') }
    finally { setExporting(null) }
  }

  const deleteArtifact = async (id) => {
    if (!confirm('Delete this document and all its history?')) return
    try {
      await api.delete(`/artifacts/${id}`)
      setArtifacts(prev => prev.filter(a => a.id !== id))
      toast.success('Deleted')
    } catch { toast.error('Failed to delete') }
  }

  return (
    <div style={styles.panel}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h2 style={styles.h2}>Generated Documents</h2>
          <p style={{ color: 'var(--text2)', fontSize: 13 }}>{artifacts.length} document{artifacts.length !== 1 ? 's' : ''}</p>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <Filter size={13} color="var(--text3)" />
          {TYPES.map(t => (
            <button
              key={t}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: 12, padding: '4px 10px', background: filter === t ? 'var(--bg4)' : 'transparent', color: filter === t ? 'var(--text)' : 'var(--text3)' }}
              onClick={() => setFilter(t)}
            >
              {t === 'all' ? 'All' : TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div style={styles.list}>
        {loading && <div style={styles.center}><div className="spinner" style={{ width: 24, height: 24, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%' }} /></div>}
        {!loading && artifacts.length === 0 && (
          <div style={styles.center}>
            <FileText size={40} color="var(--text3)" strokeWidth={1} />
            <p style={{ color: 'var(--text2)', marginTop: 10, fontSize: 14 }}>No documents yet. Generate one from chat!</p>
          </div>
        )}

        {artifacts.map(a => (
          <div key={a.id} style={styles.card} className="fade-in">
            {/* Card header */}
            <div style={styles.cardHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                <span className={`badge badge-${a.artifact_type}`}>{TYPE_LABELS[a.artifact_type] || a.artifact_type}</span>
                {editingId === a.id
                  ? <input className="input" value={editTitle} onChange={e => setEditTitle(e.target.value)} style={{ flex: 1, fontSize: 14, padding: '5px 10px' }} />
                  : <span style={styles.cardTitle}>{a.title}</span>
                }
                <span style={{ color: 'var(--text3)', fontSize: 12, flexShrink: 0 }}>v{a.version}</span>
              </div>
              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                {editingId === a.id ? (
                  <>
                    <button className="btn btn-primary btn-sm" onClick={() => saveEdit(a.id)} disabled={saving}>
                      <Save size={13} /> {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setEditingId(null)}><X size={14} /></button>
                  </>
                ) : (
                  <>
                    <button className="btn btn-ghost btn-sm btn-icon" title="Edit in chat" onClick={() => onEdit(a)}><Edit2 size={13} /></button>
                    <button className="btn btn-ghost btn-sm btn-icon" title="Edit inline" onClick={() => startEdit(a)}><FileText size={13} /></button>
                    <button className="btn btn-ghost btn-sm btn-icon" title="History" onClick={() => loadHistory(a.id)}><Clock size={13} /></button>
                    <div style={{ position: 'relative' }}>
                      <ExportMenu artifactId={a.id} onExport={exportArtifact} exporting={exporting} />
                    </div>
                    <button className="btn btn-ghost btn-sm btn-icon" title="Delete" onClick={() => deleteArtifact(a.id)}><Trash2 size={13} color="var(--red)" /></button>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setExpandedId(expandedId === a.id ? null : a.id)}>
                      {expandedId === a.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Meta */}
            <div style={styles.cardMeta}>
              <span>Updated {formatDistanceToNow(new Date(a.updated_at), { addSuffix: true })}</span>
              <span>Created {format(new Date(a.created_at), 'MMM d, yyyy HH:mm')}</span>
            </div>

            {/* Content */}
            {expandedId === a.id && (
              <div style={styles.content} className="fade-in">
                {editingId === a.id ? (
                  <textarea
                    value={editContent}
                    onChange={e => setEditContent(e.target.value)}
                    style={{ width: '100%', minHeight: 300, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 14, color: 'var(--text)', fontFamily: 'var(--mono)', fontSize: 13, resize: 'vertical', outline: 'none' }}
                  />
                ) : (
                  <div className="md-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{a.content_md}</ReactMarkdown></div>
                )}
              </div>
            )}

            {/* History panel */}
            {historyId === a.id && (
              <div style={styles.history} className="fade-in">
                <div style={styles.historyHeader}><Clock size={13} /> Version History</div>
                {historyLoading && <p style={{ color: 'var(--text3)', fontSize: 13 }}>Loading…</p>}
                {!historyLoading && history.length === 0 && <p style={{ color: 'var(--text3)', fontSize: 13 }}>No previous versions.</p>}
                {history.map((h, i) => (
                  <div key={i} style={styles.historyItem}>
                    <div style={{ flex: 1 }}>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>v{h.version}</span>
                      <span style={{ color: 'var(--text3)', fontSize: 12, marginLeft: 8 }}>{h.updated_at ? format(new Date(h.updated_at), 'MMM d HH:mm') : '—'}</span>
                      {h.note && <span style={{ color: 'var(--text2)', fontSize: 12, marginLeft: 8 }}>— {h.note}</span>}
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => restoreVersion(a.id, h.version)}>
                      <RotateCcw size={12} /> Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function ExportMenu({ artifactId, onExport, exporting }) {
  const [open, setOpen] = useState(false)
  const fmts = ['md', 'txt', 'docx']
  return (
    <div style={{ position: 'relative' }} onMouseLeave={() => setOpen(false)}>
      <button className="btn btn-ghost btn-sm btn-icon" title="Download" onClick={() => setOpen(o => !o)}><Download size={13} /></button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: '100%', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, zIndex: 20, overflow: 'hidden', minWidth: 90 }}>
          {fmts.map(f => (
            <button
              key={f}
              className="btn btn-ghost btn-sm"
              style={{ width: '100%', justifyContent: 'flex-start', borderRadius: 0, padding: '8px 14px', fontSize: 13 }}
              disabled={exporting === `${artifactId}-${f}`}
              onClick={() => { onExport(artifactId, f); setOpen(false) }}
            >
              .{f}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const styles = {
  panel: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 28px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0, flexWrap: 'wrap', gap: 12 },
  h2: { fontSize: 18, fontWeight: 700, letterSpacing: '-0.4px', marginBottom: 2 },
  list: { flex: 1, overflowY: 'auto', padding: '16px 28px', display: 'flex', flexDirection: 'column', gap: 12 },
  card: { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 18px', transition: 'border-color 0.15s' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  cardTitle: { fontWeight: 600, fontSize: 14, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  cardMeta: { display: 'flex', gap: 16, marginTop: 6, color: 'var(--text3)', fontSize: 12 },
  content: { marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' },
  history: { marginTop: 12, padding: '12px 14px', background: 'var(--bg3)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 },
  historyHeader: { display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13, marginBottom: 4 },
  historyItem: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--border)' },
  center: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', gap: 8 },
}
