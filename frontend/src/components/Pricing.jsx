import { useState } from 'react'
import { Check, Coins, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

const plans = [
  { id: 'starter', name: 'Starter', price: '$9/mo', credits: '100 credits', features: ['No watermark after Stripe webhook setup', 'Social ad templates', 'Generation history'] },
  { id: 'pro', name: 'Pro', price: '$29/mo', credits: '500 credits', features: ['For creators and agencies', 'Batch-ready architecture', 'Priority template expansion'] },
]

export default function Pricing({ refreshUser }) {
  const [message, setMessage] = useState('')

  async function checkout(plan) {
    setMessage('')
    try {
      const res = await api.checkout(plan)
      if (res.checkout_url) window.location.href = res.checkout_url
      else setMessage(res.message || `Mock checkout ready for ${plan}`)
    } catch (err) { setMessage(err.message) }
  }

  async function addDevCredits() {
    try {
      const res = await api.addDevCredits(50)
      setMessage(`Development credits added. New balance: ${res.credits}`)
      refreshUser?.()
    } catch (err) { setMessage(err.message) }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="text-center mb-8">
        <h1 className="font-space text-4xl font-bold gradient-text">Pricing for your SaaS MVP</h1>
        <p className="text-muted mt-2">Stripe-ready checkout is included. Configure keys in backend .env to activate real payments.</p>
      </div>
      {message && <div className="mb-6 p-4 rounded-2xl border border-accent/20 bg-accent/10 text-accent text-sm">{message}</div>}
      <div className="grid md:grid-cols-2 gap-5">
        {plans.map(plan => (
          <div key={plan.id} className="glass rounded-3xl p-7">
            <div className="flex items-center gap-3 mb-4"><div className="w-11 h-11 rounded-2xl bg-primary/20 text-primary flex items-center justify-center"><Zap className="w-5 h-5" /></div><div><h2 className="font-space text-2xl font-bold">{plan.name}</h2><p className="text-muted text-sm">{plan.credits}</p></div></div>
            <div className="text-4xl font-bold mb-5">{plan.price}</div>
            <ul className="space-y-3 mb-6">{plan.features.map(f => <li key={f} className="flex gap-2 text-sm"><Check className="w-4 h-4 text-accent mt-0.5" /> {f}</li>)}</ul>
            <Button className="w-full" onClick={() => checkout(plan.id)}>Choose {plan.name}</Button>
          </div>
        ))}
      </div>
      <div className="glass rounded-3xl p-6 mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div><h3 className="font-bold flex items-center gap-2"><Coins className="w-5 h-5 text-amber-200" /> Development helper</h3><p className="text-sm text-muted mt-1">Only works when ENVIRONMENT=development.</p></div>
        <Button variant="outline" onClick={addDevCredits}>Add 50 dev credits</Button>
      </div>
    </div>
  )
}
