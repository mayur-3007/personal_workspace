import { useState, useEffect, useRef } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import { Upload, File, Trash2, FileText, FileType, Eye, X } from 'lucide-react'
import { format } from 'date-fns'

const FILE_ICONS = { pdf: '📄', docx: '📝', doc: '📝', txt: '📃', md: '🗒️' }
const ALLOWED = '.txt,.md,.pdf,.docx,.doc'

function fmtSize(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(1) + ' MB'
}

export default function DocumentsPanel({ envId }) {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [previewDoc, setPreviewDoc] = useState(null)
  const fileRef = useRef()

  useEffect(() => { fetchDocs() }, [envId])

  const fetchDocs = async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/documents/env/${envId}`)
      setDocs(data)
    } catch { toast.error('Failed to load documents') }
    finally { setLoading(false) }
  }

  const upload = async (files) => {
    if (!files || files.length === 0) return
    setUploading(true)
    const results = []
    for (const file of Array.from(files)) {
      const form = new FormData()
      form.append('file', file)
      try {
        const { data } = await api.post(`/documents/env/${envId}/upload`, form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        results.push(data)
        toast.success(`Uploaded: ${file.name}`)
      } catch (err) {
        toast.error(`Failed: ${file.name} — ${err.response?.data?.detail || err.message}`)
      }
    }
    setDocs(prev => [...results, ...prev])
    setUploading(false)
  }

  const deleteDoc = async (id) => {
    if (!confirm('Delete this document? It will no longer be used as context.')) return
    try {
      await api.delete(`/documents/${id}`)
      setDocs(prev => prev.filter(d => d.id !== id))
      toast.success('Deleted')
    } catch { toast.error('Failed to delete') }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    upload(e.dataTransfer.files)
  }

  const ext = (name) => name.split('.').pop().toLowerCase()

  return (
    <div style={styles.panel}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.h2}>Uploaded Documents</h2>
          <p style={{ color: 'var(--text2)', fontSize: 13 }}>
            {docs.length} file{docs.length !== 1 ? 's' : ''} — used as AI context in all chats
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
          <Upload size={14} /> {uploading ? 'Uploading…' : 'Upload Files'}
        </button>
        <input ref={fileRef} type="file" accept={ALLOWED} multiple style={{ display: 'none' }} onChange={e => upload(e.target.files)} />
      </div>

      {/* Drop zone */}
      <div
        style={{ ...styles.dropZone, borderColor: dragOver ? 'var(--accent)' : 'var(--border)', background: dragOver ? 'var(--accent-glow)' : 'transparent' }}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
      >
        <Upload size={20} color={dragOver ? 'var(--accent)' : 'var(--text3)'} />
        <span style={{ fontSize: 14, color: dragOver ? 'var(--accent2)' : 'var(--text2)' }}>
          {dragOver ? 'Drop to upload' : 'Drag & drop files or click — .txt, .md, .pdf, .docx'}
        </span>
      </div>

      {/* File list */}
      <div style={styles.list}>
        {loading && <div style={styles.center}><div className="spinner" style={{ width: 24, height: 24, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%' }} /></div>}
        {!loading && docs.length === 0 && (
          <div style={styles.center}>
            <FileText size={40} color="var(--text3)" strokeWidth={1} />
            <p style={{ color: 'var(--text2)', fontSize: 14, marginTop: 10 }}>No files uploaded yet. Upload documents to give the AI context.</p>
          </div>
        )}
        {docs.map(doc => (
          <div key={doc.id} style={styles.docRow} className="fade-in">
            <span style={{ fontSize: 22 }}>{FILE_ICONS[ext(doc.original_name)] || '📁'}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={styles.docName}>{doc.original_name}</div>
              <div style={styles.docMeta}>
                {fmtSize(doc.file_size)} · Uploaded {format(new Date(doc.uploaded_at), 'MMM d, yyyy HH:mm')}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="btn btn-ghost btn-sm btn-icon" title="Delete" onClick={() => deleteDoc(doc.id)}>
                <Trash2 size={14} color="var(--red)" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div style={styles.footer}>
        <div style={styles.infoBox}>
          <strong>How it works:</strong> All uploaded files are automatically extracted and used as context when you chat with the AI in this environment. Upload meeting transcripts, requirements, or notes — then ask the AI to generate MOMs, Notes, or Risks from them.
        </div>
      </div>
    </div>
  )
}

const styles = {
  panel: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 28px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0, gap: 12, flexWrap: 'wrap' },
  h2: { fontSize: 18, fontWeight: 700, letterSpacing: '-0.4px', marginBottom: 2 },
  dropZone: { margin: '16px 28px 0', border: '2px dashed', borderRadius: 12, padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: 'pointer', transition: 'all 0.15s', flexShrink: 0 },
  list: { flex: 1, overflowY: 'auto', padding: '16px 28px', display: 'flex', flexDirection: 'column', gap: 8 },
  docRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 10 },
  docName: { fontWeight: 500, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  docMeta: { color: 'var(--text3)', fontSize: 12, marginTop: 2 },
  center: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', gap: 8 },
  footer: { padding: '12px 28px 20px', flexShrink: 0 },
  infoBox: { background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: 'var(--text2)', lineHeight: 1.6 },
}
