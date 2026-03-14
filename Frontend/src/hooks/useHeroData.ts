/**
 * Hook to fetch hero section data from API
 */

import { useState, useEffect } from 'react'
import { api, type HeroData } from '../services/api'

const FALLBACK: HeroData = {
  title: 'Elegance in Every Scent',
  subtitle: 'Discover luxury fragrances crafted for the extraordinary',
  video_url: null,
}

export function useHeroData() {
  const [data, setData] = useState<HeroData>(FALLBACK)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .getHomeHero()
      .then(setData)
      .catch(() => setData(FALLBACK))
      .finally(() => setLoading(false))
  }, [])

  return { data, loading }
}
