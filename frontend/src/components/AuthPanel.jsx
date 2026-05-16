import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api, setToken } from '@/lib/api'

export default function AuthPanel({ onAuth }) {
  const [mode, setMode] = useState('register')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const payload = mode === 'register' ? { email, password, full_name: fullName } : { email, password }
      const res = mode === 'register' ? await api.register(payload) : await api.login(payload)
      setToken(res.access_token)
      onAuth(res.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
      <form onSubmit={submit} className="glass rounded-3xl p-8 w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/20 text-primary flex items-center justify-center mb-4"><Sparkles className="w-7 h-7" /></div>
          <h1 className="font-space text-3xl font-bold gradient-text">AdFusion AI</h1>
          <p className="text-sm text-muted mt-2">Create influencer-style product ads from two images.</p>
        </div>
        <div className="grid grid-cols-2 rounded-xl bg-white/5 p-1 mb-5">
          <button type="button" onClick={() => setMode('register')} className={`py-2 rounded-lg text-sm font-semibold ${mode === 'register' ? 'bg-white/10' : 'text-muted'}`}>Register</button>
          <button type="button" onClick={() => setMode('login')} className={`py-2 rounded-lg text-sm font-semibold ${mode === 'login' ? 'bg-white/10' : 'text-muted'}`}>Login</button>
        </div>
        {mode === 'register' && <input className="w-full mb-3 px-4 py-3 rounded-xl bg-white/5 border border-border outline-none focus:border-primary" placeholder="Full name" value={fullName} onChange={e => setFullName(e.target.value)} />}
        <input className="w-full mb-3 px-4 py-3 rounded-xl bg-white/5 border border-border outline-none focus:border-primary" placeholder="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input className="w-full mb-4 px-4 py-3 rounded-xl bg-white/5 border border-border outline-none focus:border-primary" placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
        {error && <div className="mb-4 text-sm text-red-200 bg-red-500/10 border border-red-500/20 rounded-xl p-3">{error}</div>}
        <Button className="w-full" size="lg" disabled={loading}>{loading ? 'Please wait...' : mode === 'register' ? 'Create account' : 'Login'}</Button>
        <p className="text-xs text-muted mt-4 text-center">New users receive free credits for testing.</p>
      </form>
    </div>
  )
}
