import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, ShieldAlert, WandSparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import ImageUploadZone from '@/components/ImageUploadZone'
import ProcessingStatus from '@/components/ProcessingStatus'
import ResultDisplay from '@/components/ResultDisplay'
import StyleSelector from '@/components/StyleSelector'
import ConsentBanner from '@/components/ConsentBanner'
import { api } from '@/lib/api'

export default function ImageCombiner({ user, refreshUser }) {
  const [personImage, setPersonImage] = useState(null)
  const [productImage, setProductImage] = useState(null)
  const [selectedStyle, setSelectedStyle] = useState('instagram_ad')
  const [mode, setMode] = useState('poster')
  const [consentGiven, setConsentGiven] = useState(false)
  const [brandName, setBrandName] = useState('')
  const [headline, setHeadline] = useState('Launch Your Product')
  const [subheadline, setSubheadline] = useState('Professional promotional creative in seconds')
  const [cta, setCta] = useState('Order Now')
  const [processing, setProcessing] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!processing) return
    const timings = [0, 900, 1800, 2800]
    const timers = timings.map((t, i) => setTimeout(() => setCurrentStep(i), t))
    return () => timers.forEach(clearTimeout)
  }, [processing])

  const handleGenerate = async () => {
    if (!personImage || !productImage || !consentGiven) return
    setProcessing(true)
    setError(null)
    setResult(null)
    setCurrentStep(0)
    try {
      const form = new FormData()
      form.append('person_image', personImage.file)
      form.append('product_image', productImage.file)
      form.append('style', selectedStyle)
      form.append('mode', mode)
      form.append('brand_name', brandName)
      form.append('headline', headline)
      form.append('subheadline', subheadline)
      form.append('cta', cta)
      form.append('consent_confirmed', consentGiven ? 'true' : 'false')
      const generated = await api.generate(form)
      setResult(generated)
      refreshUser?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setProcessing(false)
      setCurrentStep(3)
    }
  }

  const handleReset = () => {
    setPersonImage(null)
    setProductImage(null)
    setResult(null)
    setError(null)
    setCurrentStep(0)
    setConsentGiven(false)
  }

  const canGenerate = personImage && productImage && consentGiven && !processing && user?.credits > 0

  return (
    <div className="min-h-screen bg-background font-inter">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl" />
      </div>
      <div className="relative z-10 max-w-5xl mx-auto px-4 py-8 md:py-12">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-full mb-5">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-primary text-sm font-semibold">Influencer Product Ad Generator</span>
          </div>
          <h1 className="font-space text-4xl md:text-6xl font-bold mb-4">
            <span className="gradient-text">Turn Two Photos into</span><br />
            <span className="text-foreground">A Pro Ad Creative</span>
          </h1>
          <p className="text-muted text-base md:text-lg max-w-2xl mx-auto leading-relaxed">Upload a person photo + product photo. Generate a polished promotional image for social media, product launches, and creator marketing.</p>
        </motion.div>

        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}>
              {!processing ? (
                <div className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-5">
                    <ImageUploadZone label="Person / Influencer" sublabel="— Model or ambassador" image={personImage} onImageChange={setPersonImage} accentColor="purple" />
                    <ImageUploadZone label="Product" sublabel="— Item to promote" image={productImage} onImageChange={setProductImage} accentColor="cyan" />
                  </div>

                  <div className="glass rounded-3xl p-5"><StyleSelector selected={selectedStyle} onSelect={setSelectedStyle} /></div>

                  <div className="glass rounded-3xl p-5">
                    <h3 className="font-space text-lg font-bold mb-4">Campaign details</h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      <Field label="Brand / product name" value={brandName} onChange={setBrandName} placeholder="e.g. GlowLab Serum" />
                      <Field label="Headline" value={headline} onChange={setHeadline} placeholder="e.g. Glow naturally" />
                      <Field label="Subheadline" value={subheadline} onChange={setSubheadline} placeholder="Short benefit line" />
                      <Field label="CTA" value={cta} onChange={setCta} placeholder="Order Now" />
                    </div>
                    <div className="mt-5 grid md:grid-cols-2 gap-3">
                      <button onClick={() => setMode('poster')} className={`rounded-2xl border p-4 text-left ${mode === 'poster' ? 'border-primary bg-primary/15' : 'border-border bg-white/[0.03]'}`}>
                        <div className="font-bold">Smart poster mode</div>
                        <div className="text-xs text-muted mt-1">Fast, reliable, no paid AI background needed.</div>
                      </button>
                      <button onClick={() => setMode('ai_background')} className={`rounded-2xl border p-4 text-left ${mode === 'ai_background' ? 'border-accent bg-accent/10' : 'border-border bg-white/[0.03]'}`}>
                        <div className="font-bold flex items-center gap-2"><WandSparkles className="w-4 h-4" /> AI background mode</div>
                        <div className="text-xs text-muted mt-1">Uses Hugging Face FLUX if configured in backend .env.</div>
                      </button>
                    </div>
                  </div>

                  <ConsentBanner checked={consentGiven} onChange={setConsentGiven} />

                  <div className="flex flex-col items-center gap-3">
                    <Button size="lg" disabled={!canGenerate} onClick={handleGenerate} className="gap-2 px-10 py-6 text-base rounded-xl shadow-lg w-full md:w-auto">
                      <Sparkles className="w-5 h-5" /> Generate Ad Creative
                    </Button>
                    {!consentGiven && (personImage || productImage) && <div className="flex items-center gap-1.5 text-xs text-amber-300"><ShieldAlert className="w-3.5 h-3.5" /> Please confirm consent to enable generation</div>}
                    {user?.credits <= 0 && <p className="text-center text-xs text-red-200">You have no credits left. Open Pricing to add more.</p>}
                    {(!personImage || !productImage) && <p className="text-center text-xs text-muted">Upload both images to continue</p>}
                  </div>

                  {error && <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-100 text-sm text-center">{error}</div>}
                </div>
              ) : <div className="flex justify-center py-8"><ProcessingStatus currentStep={currentStep} /></div>}
            </motion.div>
          ) : <motion.div key="result" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}><ResultDisplay result={result} onReset={handleReset} /></motion.div>}
        </AnimatePresence>
      </div>
    </div>
  )
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-white/90 mb-2 block">{label}</span>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full px-4 py-3 bg-white/5 border border-border rounded-xl text-sm text-white placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50" />
    </label>
  )
}
