import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'
import { Zap } from 'lucide-react'

export default function RegisterPage() {
  const [form, setForm] = useState({ email: '', username: '', password: '' })
  const [loading, setLoading] = useState(false)
  const { register, login } = useAuthStore()
  const navigate = useNavigate()

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register(form.email, form.username, form.password)
      await login(form.email, form.password)
      toast.success('Account created!')
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed')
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
        <h1 style={styles.h1}>Create account</h1>
        <p style={styles.sub}>Your AI-powered workspace awaits</p>

        <form onSubmit={submit} style={styles.form}>
          {[
            { key: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' },
            { key: 'username', label: 'Username', type: 'text', placeholder: 'yourname' },
            { key: 'password', label: 'Password', type: 'password', placeholder: '••••••••' },
          ].map(({ key, label, type, placeholder }) => (
            <div key={key} style={{ marginBottom: 14 }}>
              <label style={styles.label}>{label}</label>
              <input className="input" type={type} value={form[key]} onChange={set(key)} placeholder={placeholder} required />
            </div>
          ))}

          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '11px', marginTop: 6 }}>
            {loading ? 'Creating...' : 'Create account'}
          </button>
        </form>

        <p style={styles.foot}>
          Have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  glow: { position: 'absolute', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(91,115,255,0.12) 0%, transparent 70%)', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', pointerEvents: 'none' },
  box: { width: '100%', maxWidth: 400, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 20, padding: '36px 32px' },
  logo: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 },
  logoText: { fontWeight: 700, fontSize: 20, letterSpacing: '-0.5px' },
  h1: { fontSize: 24, fontWeight: 700, marginBottom: 6, letterSpacing: '-0.5px' },
  sub: { color: 'var(--text2)', fontSize: 14, marginBottom: 28 },
  form: { display: 'flex', flexDirection: 'column' },
  label: { display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text2)', marginBottom: 6 },
  foot: { textAlign: 'center', fontSize: 14, color: 'var(--text2)', marginTop: 20 },
}
