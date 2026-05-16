import { ShieldCheck } from 'lucide-react'

export default function ConsentBanner({ checked, onChange }) {
  return (
    <label className="flex gap-3 p-4 rounded-2xl border border-amber-400/25 bg-amber-400/8 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 accent-purple-500" />
      <div>
        <div className="flex items-center gap-2 font-semibold text-amber-100"><ShieldCheck className="w-4 h-4" /> Consent and rights confirmation</div>
        <p className="text-xs text-amber-100/75 mt-1 leading-relaxed">I confirm I own or have permission to use the person image and product image for promotional content. I understand this tool must not be used for impersonation, deception, or unauthorised celebrity/influencer ads.</p>
      </div>
    </label>
  )
}
