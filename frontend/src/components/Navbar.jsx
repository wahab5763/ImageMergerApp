import { Sparkles, LogOut, Coins, LayoutDashboard } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function Navbar({ user, page, setPage, onLogout }) {
  return (
    <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-xl border-b border-border">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <button onClick={() => setPage('create')} className="flex items-center gap-2 font-space text-lg font-bold">
          <span className="w-9 h-9 rounded-xl bg-primary/20 text-primary flex items-center justify-center"><Sparkles className="w-5 h-5" /></span>
          AdFusion AI
        </button>
        {user && (
          <div className="flex items-center gap-2">
            <button onClick={() => setPage('create')} className={`hidden md:block px-3 py-2 text-sm rounded-lg ${page === 'create' ? 'bg-white/10' : 'text-muted hover:text-white'}`}>Create</button>
            <button onClick={() => setPage('dashboard')} className={`px-3 py-2 text-sm rounded-lg flex items-center gap-2 ${page === 'dashboard' ? 'bg-white/10' : 'text-muted hover:text-white'}`}><LayoutDashboard className="w-4 h-4" /> History</button>
            <button onClick={() => setPage('pricing')} className={`px-3 py-2 text-sm rounded-lg ${page === 'pricing' ? 'bg-white/10' : 'text-muted hover:text-white'}`}>Pricing</button>
            <div className="hidden sm:flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-400/10 text-amber-200 text-sm"><Coins className="w-4 h-4" /> {user.credits}</div>
            <Button size="sm" variant="ghost" onClick={onLogout}><LogOut className="w-4 h-4" /></Button>
          </div>
        )}
      </div>
    </div>
  )
}
