import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { useEnvStore } from '../store/envStore'
import toast from 'react-hot-toast'
import { Plus, Zap, LogOut, Folder, ChevronRight, Trash2, Edit2, Check, X } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

export default function DashboardPage() {
  const { user, logout } = useAuthStore()
  const { environments, loading, fetchEnvironments, createEnvironment, updateEnvironment, deleteEnvironment } = useEnvStore()
  const navigate = useNavigate()

  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')

  useEffect(() => { fetchEnvironments() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    setCreating(true)
    try {
      const env = await createEnvironment(newName.trim(), newDesc.trim())
      toast.success('Environment created!')
      setShowCreate(false); setNewName(''); setNewDesc('')
      navigate(`/workspace/${env.id}`)
    } catch { toast.error('Failed to create environment') }
    finally { setCreating(false) }
  }

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    if (!confirm('Delete this environment and all its data?')) return
    try { await deleteEnvironment(id); toast.success('Deleted') }
    catch { toast.error('Failed to delete') }
  }

  const handleEditSave = async (e, id) => {
    e.stopPropagation()
    try { await updateEnvironment(id, editName, ''); setEditingId(null); toast.success('Renamed') }
    catch { toast.error('Failed to rename') }
  }

  return (
    <div style={styles.page}>
      <div style={styles.glow} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <Zap size={20} color="var(--accent)" fill="var(--accent)" />
          <span style={{ fontWeight: 700, fontSize: 18, letterSpacing: '-0.5px' }}>EnvFlow</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: 'var(--text2)', fontSize: 14 }}>@{user?.username}</span>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => { logout(); navigate('/login') }} title="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main style={styles.main}>
        <div style={styles.titleRow}>
          <div>
            <h1 style={styles.h1}>Your Environments</h1>
            <p style={styles.sub}>Each environment is an isolated AI workspace</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Environment
          </button>
        </div>

        {/* Create form */}
        {showCreate && (
          <form onSubmit={handleCreate} style={styles.createCard} className="fade-in">
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>New Environment</h3>
            <input className="input" placeholder="Environment name *" value={newName} onChange={e => setNewName(e.target.value)} required style={{ marginBottom: 10 }} autoFocus />
            <input className="input" placeholder="Description (optional)" value={newDesc} onChange={e => setNewDesc(e.target.value)} style={{ marginBottom: 14 }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary btn-sm" type="submit" disabled={creating}>{creating ? 'Creating...' : 'Create'}</button>
              <button className="btn btn-ghost btn-sm" type="button" onClick={() => setShowCreate(false)}>Cancel</button>
            </div>
          </form>
        )}

        {loading ? (
          <div style={styles.empty}><div className="spinner" style={{ width: 28, height: 28, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%' }} /></div>
        ) : environments.length === 0 ? (
          <div style={styles.empty}>
            <Folder size={48} color="var(--text3)" strokeWidth={1} />
            <p style={{ color: 'var(--text2)', marginTop: 12 }}>No environments yet. Create your first one!</p>
          </div>
        ) : (
          <div style={styles.grid}>
            {environments.map(env => (
              <div key={env.id} style={styles.envCard} className="fade-in" onClick={() => navigate(`/workspace/${env.id}`)}>
                <div style={styles.envHeader}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                    <div style={styles.envIcon}><Folder size={18} color="var(--accent)" /></div>
                    {editingId === env.id ? (
                      <input
                        className="input"
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        onClick={e => e.stopPropagation()}
                        style={{ flex: 1, fontSize: 14, padding: '5px 8px' }}
                        autoFocus
                      />
                    ) : (
                      <span style={styles.envName}>{env.name}</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
                    {editingId === env.id ? (
                      <>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={e => handleEditSave(e, env.id)}><Check size={14} color="var(--green)" /></button>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setEditingId(null)}><X size={14} /></button>
                      </>
                    ) : (
                      <>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={e => { e.stopPropagation(); setEditingId(env.id); setEditName(env.name) }} title="Rename"><Edit2 size={14} /></button>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={e => handleDelete(e, env.id)} title="Delete"><Trash2 size={14} color="var(--red)" /></button>
                      </>
                    )}
                  </div>
                </div>
                {env.description && <p style={styles.envDesc}>{env.description}</p>}
                <div style={styles.envFooter}>
                  <span style={{ color: 'var(--text3)', fontSize: 12 }}>
                    Updated {formatDistanceToNow(new Date(env.updated_at), { addSuffix: true })}
                  </span>
                  <ChevronRight size={14} color="var(--text3)" />
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' },
  glow: { position: 'fixed', width: 800, height: 800, borderRadius: '50%', background: 'radial-gradient(circle, rgba(91,115,255,0.06) 0%, transparent 70%)', top: '30%', left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none', zIndex: 0 },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 32px', borderBottom: '1px solid var(--border)', background: 'rgba(13,15,18,0.8)', backdropFilter: 'blur(12px)', position: 'sticky', top: 0, zIndex: 10 },
  logo: { display: 'flex', alignItems: 'center', gap: 8 },
  main: { maxWidth: 960, width: '100%', margin: '0 auto', padding: '40px 24px', position: 'relative', zIndex: 1 },
  titleRow: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32, flexWrap: 'wrap', gap: 16 },
  h1: { fontSize: 28, fontWeight: 700, letterSpacing: '-0.8px', marginBottom: 4 },
  sub: { color: 'var(--text2)', fontSize: 15 },
  createCard: { background: 'var(--bg2)', border: '1px solid var(--accent)', borderRadius: 14, padding: 20, marginBottom: 24, boxShadow: '0 0 0 1px rgba(91,115,255,0.1), 0 0 24px rgba(91,115,255,0.08)' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 },
  envCard: { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, cursor: 'pointer', transition: 'border-color 0.15s, transform 0.15s, box-shadow 0.15s', ':hover': {} },
  envHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 },
  envIcon: { width: 36, height: 36, background: 'var(--accent-glow)', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  envName: { fontWeight: 600, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  envDesc: { color: 'var(--text2)', fontSize: 13, marginBottom: 12, lineHeight: 1.5 },
  envFooter: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 8 },
}
