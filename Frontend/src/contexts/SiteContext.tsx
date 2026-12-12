import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { APP_CONFIG } from '../config/constants'

export interface SiteSettings {
  site_name: string
  tagline: string
  support_email: string
  support_phone: string
  currency: string
  seo_title: string
  seo_description: string
  footer_text: string
}

export interface SiteBlock {
  key: string
  title: string
  subtitle: string
  body: string
  is_active: boolean
  extra: Record<string, string | number | boolean>
}

const FALLBACK_SETTINGS: SiteSettings = {
  site_name: APP_CONFIG.name,
  tagline: APP_CONFIG.tagline,
  support_email: APP_CONFIG.supportEmail,
  support_phone: '',
  currency: 'INR',
  seo_title: `${APP_CONFIG.name} | ${APP_CONFIG.tagline}`,
  seo_description: '',
  footer_text: 'Crafted for the discerning.',
}

interface SiteContextValue {
  settings: SiteSettings
  ready: boolean
  block: (key: string) => SiteBlock | undefined
}

const SiteContext = createContext<SiteContextValue>({
  settings: FALLBACK_SETTINGS,
  ready: false,
  block: () => undefined,
})

export function SiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(FALLBACK_SETTINGS)
  const [blocks, setBlocks] = useState<Record<string, SiteBlock>>({})
  const [ready, setReady] = useState(false)

  useEffect(() => {
    fetch(`${APP_CONFIG.backendUrl}/api/content/site`)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!data) return
        setSettings({ ...FALLBACK_SETTINGS, ...data.settings })
        setBlocks(data.blocks || {})
        if (data.settings?.seo_title) document.title = data.settings.seo_title
      })
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])

  return (
    <SiteContext.Provider value={{ settings, ready, block: key => blocks[key] }}>
      {children}
    </SiteContext.Provider>
  )
}

export function useSite() {
  return useContext(SiteContext)
}
