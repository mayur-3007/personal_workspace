import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'
import { Zap, Mail, Lock } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.glow} />
      <div style={styles.box} className="fade-in">
        <div style={styles.logo}>
          <Zap size={22} color="var(--accent)" fill="var(--accent)" />
          <span style={styles.logoText}>EnvFlow</span>
        </div>
        <h1 style={styles.h1}>Welcome back</h1>
        <p style={styles.sub}>Sign in to your AI workspace</p>

        <form onSubmit={submit} style={styles.form}>
          <label style={styles.label}>
            <Mail size={14} color="var(--text3)" />
            Email
          </label>
          <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required style={{ marginBottom: 14 }} />

          <label style={styles.label}>
            <Lock size={14} color="var(--text3)" />
            Password
          </label>
          <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required style={{ marginBottom: 20 }} />

          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '11px' }}>
            {loading ? <span className="spinner" style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block' }} /> : 'Sign in'}
          </button>
        </form>

        <p style={styles.foot}>
          No account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  glow: { position: 'absolute', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(91,115,255,0.12) 0%, transparent 70%)', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', pointerEvents: 'none' },
  box: { width: '100%', maxWidth: 400, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 20, padding: '36px 32px', position: 'relative' },
  logo: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 },
  logoText: { fontWeight: 700, fontSize: 20, letterSpacing: '-0.5px' },
  h1: { fontSize: 24, fontWeight: 700, marginBottom: 6, letterSpacing: '-0.5px' },
  sub: { color: 'var(--text2)', fontSize: 14, marginBottom: 28 },
  form: { display: 'flex', flexDirection: 'column' },
  label: { display: 'flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 500, color: 'var(--text2)', marginBottom: 6 },
  foot: { textAlign: 'center', fontSize: 14, color: 'var(--text2)', marginTop: 20 },
}
