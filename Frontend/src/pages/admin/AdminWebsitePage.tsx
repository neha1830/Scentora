import { useCallback, useEffect, useState } from 'react'
import { getToken } from '../../contexts/AuthContext'
import { APP_CONFIG } from '../../config/constants'
import type { SiteBlock, SiteSettings } from '../../contexts/SiteContext'
import { ImageUploader } from '../../components/admin/ImageUploader'

interface TestimonialRow {
  id: number
  customer_name: string
  text: string
  rating: number | null
  is_approved: boolean
  sort_order: number
}

const SECTION_LABELS: Record<string, string> = {
  home_hero: 'Hero',
  home_featured: 'Featured products',
  home_arrivals: 'New arrivals',
  home_scent: 'Shop by scent family',
  home_occasion: 'Shop by occasion',
  brand_story: 'Brand story',
  home_testimonials: 'Testimonials heading',
  newsletter: 'Newsletter',
  promo: 'Welcome offer & coupon',
}

const fieldClass = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-amber-500'
const labelClass = 'block text-xs font-medium text-gray-500 mb-1'

export default function AdminWebsitePage() {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [blocks, setBlocks] = useState<SiteBlock[]>([])
  const [reviews, setReviews] = useState<TestimonialRow[]>([])
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState('')
  const [reviewForm, setReviewForm] = useState({ customer_name: '', text: '', rating: 5 })

  const headers = () => ({
    Authorization: `Bearer ${getToken()}`,
    'Content-Type': 'application/json',
  })

  const load = useCallback(async () => {
    const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/site`, { headers: headers() })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Could not load website content')
    setSettings(data.settings)
    setBlocks(data.blocks)
    setReviews(data.testimonials)
  }, [])

  useEffect(() => {
    load().catch(err => setMessage(err.message))
  }, [load])

  const saveSettings = async () => {
    if (!settings) return
    setSaving('settings')
    setMessage('')
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/settings`, {
        method: 'PUT',
        headers: headers(),
        body: JSON.stringify(settings),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')
      setSettings(data)
      setMessage('Store details saved.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving('')
    }
  }

  const saveBlock = async (block: SiteBlock) => {
    setSaving(block.key)
    setMessage('')
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/content/${block.key}`, {
        method: 'PUT',
        headers: headers(),
        body: JSON.stringify(block),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')
      setBlocks(prev => prev.map(b => (b.key === block.key ? data : b)))
      setMessage(`${SECTION_LABELS[block.key] || block.key} saved.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving('')
    }
  }

  const updateBlock = (key: string, patch: Partial<SiteBlock>) => {
    setBlocks(prev => prev.map(b => (b.key === key ? { ...b, ...patch } : b)))
  }

  const updateExtra = (key: string, field: string, value: string | number | boolean) => {
    setBlocks(prev => prev.map(b => (
      b.key === key ? { ...b, extra: { ...b.extra, [field]: value } } : b
    )))
  }

  const addReview = async () => {
    setSaving('review')
    setMessage('')
    try {
      const res = await fetch(`${APP_CONFIG.backendUrl}/api/admin/testimonials`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ ...reviewForm, is_approved: true }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not add review')
      setReviewForm({ customer_name: '', text: '', rating: 5 })
      await load()
      setMessage('Review added.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not add review')
    } finally {
      setSaving('')
    }
  }

  const toggleReview = async (row: TestimonialRow) => {
    await fetch(`${APP_CONFIG.backendUrl}/api/admin/testimonials/${row.id}`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({ is_approved: !row.is_approved }),
    })
    setReviews(prev => prev.map(r => (r.id === row.id ? { ...r, is_approved: !r.is_approved } : r)))
  }

  const deleteReview = async (id: number) => {
    await fetch(`${APP_CONFIG.backendUrl}/api/admin/testimonials/${id}`, {
      method: 'DELETE',
      headers: headers(),
    })
    setReviews(prev => prev.filter(r => r.id !== id))
  }

  if (!settings) {
    return <p className="text-gray-500 text-sm">{message || 'Loading website…'}</p>
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Website</h1>
        <p className="text-gray-500 text-sm mt-1">
          Store name, homepage wording, the welcome offer, and customer reviews. Products and menus stay under Products and Categories.
        </p>
      </div>

      {message && (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">{message}</p>
      )}

      <section className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
        <h2 className="font-medium text-gray-900">Store details</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <label><span className={labelClass}>Site name</span>
            <input className={fieldClass} value={settings.site_name} onChange={e => setSettings({ ...settings, site_name: e.target.value })} />
          </label>
          <label><span className={labelClass}>Tagline</span>
            <input className={fieldClass} value={settings.tagline} onChange={e => setSettings({ ...settings, tagline: e.target.value })} />
          </label>
          <label><span className={labelClass}>Support email</span>
            <input className={fieldClass} value={settings.support_email} onChange={e => setSettings({ ...settings, support_email: e.target.value })} />
          </label>
          <label><span className={labelClass}>Support phone</span>
            <input className={fieldClass} value={settings.support_phone} onChange={e => setSettings({ ...settings, support_phone: e.target.value })} />
          </label>
        </div>
        <label><span className={labelClass}>Footer line</span>
          <input className={fieldClass} value={settings.footer_text} onChange={e => setSettings({ ...settings, footer_text: e.target.value })} />
        </label>
        <label><span className={labelClass}>Browser title</span>
          <input className={fieldClass} value={settings.seo_title} onChange={e => setSettings({ ...settings, seo_title: e.target.value })} />
        </label>
        <label><span className={labelClass}>Search description</span>
          <textarea className={fieldClass} rows={2} value={settings.seo_description} onChange={e => setSettings({ ...settings, seo_description: e.target.value })} />
        </label>
        <button type="button" onClick={saveSettings} disabled={saving === 'settings'} className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg disabled:opacity-50">
          {saving === 'settings' ? 'Saving…' : 'Save store details'}
        </button>
      </section>

      {blocks.map(block => (
        <section key={block.key} className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-medium text-gray-900">{SECTION_LABELS[block.key] || block.key}</h2>
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={block.is_active}
                onChange={e => updateBlock(block.key, { is_active: e.target.checked })}
              />
              Visible
            </label>
          </div>
          <label><span className={labelClass}>{block.key === 'home_hero' || block.key === 'promo' ? 'Headline' : 'Title'}</span>
            <input className={fieldClass} value={block.title} onChange={e => updateBlock(block.key, { title: e.target.value })} />
          </label>
          <label><span className={labelClass}>Subtitle</span>
            <input className={fieldClass} value={block.subtitle} onChange={e => updateBlock(block.key, { subtitle: e.target.value })} />
          </label>
          {(block.key === 'brand_story' || block.key === 'newsletter' || block.key === 'home_hero' || block.key === 'promo') && (
            <label>
              <span className={labelClass}>
                {block.key === 'home_hero' ? 'Button label' : block.key === 'newsletter' ? 'Button label' : block.key === 'promo' ? 'Form note' : 'Story'}
              </span>
              <textarea className={fieldClass} rows={block.key === 'brand_story' ? 4 : 2} value={block.body} onChange={e => updateBlock(block.key, { body: e.target.value })} />
            </label>
          )}
          {block.key === 'home_hero' && (
            <div className="space-y-4">
              <ImageUploader
                label="Hero image"
                folder="site/hero"
                value={String(block.extra.image_url || '')}
                onChange={url => updateExtra(block.key, 'image_url', url)}
              />
              <p className="text-xs text-gray-500">An image replaces the video on the homepage. Remove the image to show the video again.</p>
              <ImageUploader
                kind="video"
                label="Hero video"
                folder="site/hero"
                value={String(block.extra.video_url || '').startsWith('http') ? String(block.extra.video_url) : ''}
                onChange={url => updateExtra(block.key, 'video_url', url || '/hero-video.mp4')}
              />
            </div>
          )}
          {block.key === 'brand_story' && (
            <ImageUploader
              label="Story image"
              folder="site/story"
              value={String(block.extra.image_url || '')}
              onChange={url => updateExtra(block.key, 'image_url', url)}
            />
          )}
          {block.key === 'promo' && (
            <div className="grid sm:grid-cols-3 gap-4">
              <label><span className={labelClass}>Coupon code</span>
                <input className={fieldClass} value={String(block.extra.code || '')} onChange={e => updateExtra(block.key, 'code', e.target.value.toUpperCase())} />
              </label>
              <label><span className={labelClass}>Discount %</span>
                <input type="number" className={fieldClass} value={Number(block.extra.percent || 0)} onChange={e => updateExtra(block.key, 'percent', Number(e.target.value))} />
              </label>
              <label><span className={labelClass}>Button</span>
                <input className={fieldClass} value={String(block.extra.button || '')} onChange={e => updateExtra(block.key, 'button', e.target.value)} />
              </label>
              <label className="sm:col-span-3"><span className={labelClass}>Checkout banner</span>
                <input className={fieldClass} value={String(block.extra.checkout_note || '')} onChange={e => updateExtra(block.key, 'checkout_note', e.target.value)} />
              </label>
              <label className="sm:col-span-3"><span className={labelClass}>Success message</span>
                <input className={fieldClass} value={String(block.extra.success_text || '')} onChange={e => updateExtra(block.key, 'success_text', e.target.value)} />
              </label>
            </div>
          )}
          <button type="button" onClick={() => saveBlock(block)} disabled={saving === block.key} className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg disabled:opacity-50">
            {saving === block.key ? 'Saving…' : 'Save section'}
          </button>
        </section>
      ))}

      <section className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
        <h2 className="font-medium text-gray-900">Customer reviews</h2>
        <p className="text-gray-500 text-sm">Only approved reviews appear on the homepage.</p>
        <div className="space-y-3">
          {reviews.map(row => (
            <div key={row.id} className="border border-gray-100 rounded-lg p-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-900">{row.customer_name} · {'★'.repeat(row.rating || 0)}</p>
                <p className="text-sm text-gray-600 mt-1">{row.text}</p>
              </div>
              <div className="flex flex-col gap-2 flex-shrink-0">
                <button type="button" onClick={() => toggleReview(row)} className="text-xs text-amber-700">
                  {row.is_approved ? 'Hide' : 'Show'}
                </button>
                <button type="button" onClick={() => deleteReview(row.id)} className="text-xs text-red-600">Delete</button>
              </div>
            </div>
          ))}
          {reviews.length === 0 && <p className="text-sm text-gray-400">No reviews yet.</p>}
        </div>
        <div className="grid gap-3 pt-2">
          <input className={fieldClass} placeholder="Customer name" value={reviewForm.customer_name} onChange={e => setReviewForm(p => ({ ...p, customer_name: e.target.value }))} />
          <textarea className={fieldClass} rows={3} placeholder="Review" value={reviewForm.text} onChange={e => setReviewForm(p => ({ ...p, text: e.target.value }))} />
          <button type="button" onClick={addReview} disabled={saving === 'review'} className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg w-fit disabled:opacity-50">
            Add review
          </button>
        </div>
      </section>
    </div>
  )
}
