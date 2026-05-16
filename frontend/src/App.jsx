import { useEffect, useState } from 'react'
import AuthPanel from '@/components/AuthPanel'
import Navbar from '@/components/Navbar'
import Dashboard from '@/components/Dashboard'
import Pricing from '@/components/Pricing'
import ImageCombiner from '@/pages/ImageCombiner'
import { api, clearToken, getToken } from '@/lib/api'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState('create')

  async function refreshUser() {
    try { setUser(await api.me()) } catch { setUser(null); clearToken() }
  }

  useEffect(() => {
    async function init() {
      if (getToken()) await refreshUser()
      setLoading(false)
    }
    init()
  }, [])

  function logout() {
    clearToken()
    setUser(null)
    setPage('create')
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted">Loading...</div>
  if (!user) return <AuthPanel onAuth={setUser} />

  return (
    <>
      <Navbar user={user} page={page} setPage={setPage} onLogout={logout} />
      {page === 'create' && <ImageCombiner user={user} refreshUser={refreshUser} />}
      {page === 'dashboard' && <Dashboard />}
      {page === 'pricing' && <Pricing refreshUser={refreshUser} />}
    </>
  )
}
