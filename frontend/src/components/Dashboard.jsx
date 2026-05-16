import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Download, RefreshCw } from 'lucide-react'

export default function Dashboard() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try { setItems(await api.history()) } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-space text-3xl font-bold">Generation history</h1>
          <p className="text-muted text-sm mt-1">Your latest ad creatives.</p>
        </div>
        <Button variant="outline" onClick={load}><RefreshCw className="w-4 h-4" /> Refresh</Button>
      </div>
      {loading && <p className="text-muted">Loading...</p>}
      {error && <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-100 text-sm">{error}</div>}
      {!loading && items.length === 0 && <div className="glass rounded-3xl p-10 text-center text-muted">No generations yet. Create your first ad creative.</div>}
      <div className="grid md:grid-cols-3 gap-5">
        {items.map(item => (
          <div key={item.id} className="glass rounded-2xl overflow-hidden">
            <img src={item.result_url} alt={item.headline || 'Generated creative'} className="w-full aspect-square object-cover" />
            <div className="p-4">
              <div className="font-bold truncate">{item.headline || item.brand_name || 'Ad Creative'}</div>
              <div className="text-xs text-muted mt-1 capitalize">{item.style.replaceAll('_', ' ')} • {new Date(item.created_at).toLocaleString()}</div>
              <Button className="w-full mt-4" variant="outline" asChild><a href={item.result_url} target="_blank" rel="noreferrer" download><Download className="w-4 h-4" /> Download</a></Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
