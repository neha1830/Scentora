/**
 * Hero section - zoom in → zoom out → zoom in (ping-pong loop)
 * Uses manual seeking to reverse - works in all browsers
 */

import { useRef, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

interface HeroSectionProps {
  videoSrc?: string
  imageSrc?: string
  title?: string
  subtitle?: string
  cta?: string
}

export function HeroSection({
  videoSrc = '/hero-video.mp4',
  imageSrc = '',
  title = 'Elegance in Every Scent',
  subtitle = 'Discover luxury fragrances crafted for the extraordinary',
  cta = 'Shop the collection',
}: HeroSectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [videoReady, setVideoReady] = useState(false)

  useEffect(() => {
    setVideoReady(false)
  }, [videoSrc])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !videoSrc) return

    let rafId: number | undefined
    let lastTime = 0
    let isReversing = false

    const startReverse = () => {
      if (isReversing) return
      isReversing = true
      video.pause()

      const reverse = (timestamp: number) => {
        if (!lastTime) lastTime = timestamp
        const delta = (timestamp - lastTime) / 1000
        lastTime = timestamp

        const nextTime = Math.max(0, video.currentTime - delta)
        video.currentTime = nextTime

        if (nextTime > 0.02) {
          rafId = requestAnimationFrame(reverse)
        } else {
          video.currentTime = 0
          lastTime = 0
          isReversing = false
          rafId = undefined
          requestAnimationFrame(() => {
            video.play().catch(() => {})
          })
        }
      }
      lastTime = 0
      rafId = requestAnimationFrame(reverse)
    }

    const onTimeUpdate = () => {
      if (isReversing) return
      const { currentTime, duration } = video
      if (duration && !isNaN(duration) && currentTime >= duration - 0.1) {
        startReverse()
      }
    }

    const onEnded = () => {
      if (!isReversing) startReverse()
    }

    video.addEventListener('timeupdate', onTimeUpdate)
    video.addEventListener('ended', onEnded)
    video.play().catch(() => {})

    return () => {
      isReversing = false
      if (rafId !== undefined) cancelAnimationFrame(rafId)
      video.removeEventListener('timeupdate', onTimeUpdate)
      video.removeEventListener('ended', onEnded)
    }
  }, [videoSrc])

  return (
    <section className="on-media relative h-screen min-h-[600px] overflow-hidden bg-black">
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-950/50 via-black to-black" />
        {imageSrc ? (
          <img
            src={imageSrc}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : videoSrc ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            preload="auto"
            onLoadedData={() => setVideoReady(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        ) : null}
      </div>
      {/* Light overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/10 to-black/45 z-10 pointer-events-none" />
      {/* Text - subtle shadow only, no heavy box - bottle stays visible */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6">
        <h1 className="font-serif text-5xl md:text-7xl lg:text-8xl text-white tracking-widest mb-4 animate-fade-in drop-shadow-[0_2px_16px_rgba(0,0,0,0.45)]">
          {title}
        </h1>
        <p className="text-white/90 text-lg md:text-xl tracking-widest max-w-xl mb-12 animate-fade-in animation-delay-200 drop-shadow-[0_2px_12px_rgba(0,0,0,0.4)]">
          {subtitle}
        </p>
        <Link
          to="/shop"
          className="px-10 py-4 bg-[#f7f3ec] text-stone-900 tracking-[0.22em] text-sm uppercase hover:bg-white transition-all duration-300 animate-fade-in animation-delay-400"
        >
          {cta}
        </Link>
      </div>
      {/* Glowing particles */}
      <div className="absolute inset-0 pointer-events-none z-10 opacity-25">
        <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
        <div className="absolute top-1/3 right-1/3 w-1 h-1 bg-amber-300 rounded-full animate-pulse animation-delay-300" />
        <div className="absolute bottom-1/3 left-1/2 w-2 h-2 bg-amber-500/80 rounded-full animate-pulse animation-delay-500" />
      </div>
    </section>
  )
}
