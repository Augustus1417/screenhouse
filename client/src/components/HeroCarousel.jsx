import { useCallback, useEffect, useMemo, useState } from 'react'
import Autoplay from 'embla-carousel-autoplay'
import useEmblaCarousel from 'embla-carousel-react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { ClayButton } from './ClayButton'
import { ClayCard } from './ClayCard'
import { Poster } from './Poster'
import { CAROUSEL_CONFIG } from '../data/carouselConfig'
import { MOVIE_CONFIG, getScreeningDates } from '../data/movieConfig'
import { CAROUSEL_SLIDE_COUNT } from '../data/constants'
import { EASE_OUT, MOTION_DURATION } from '../motion'
import { formatDateLabel, getLocalDateString, getNextShowtime } from '../utils/showtimes'

const AUTOPLAY_DELAY_MS = 6000

function usePrefersReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = (event) => setReducedMotion(event.matches)
    mediaQuery.addEventListener('change', update)
    return () => mediaQuery.removeEventListener('change', update)
  }, [])

  return reducedMotion
}

function CarouselSlide({ movie, index, activeIndex, length, nextShowing, today, onSelect }) {
  const [backdropFailed, setBackdropFailed] = useState(false)
  const config = MOVIE_CONFIG[movie.id]
  const backdrop = CAROUSEL_CONFIG[movie.id]?.backdrop
  const useBackdrop = Boolean(backdrop && !backdropFailed)
  const nextLabel = nextShowing
    ? `Next showing ${nextShowing.date === today ? nextShowing.time : `${formatDateLabel(nextShowing.date)} · ${nextShowing.time}`}`
    : 'No more showings today'

  return <div className="relative min-w-0 flex-[0_0_100%]" role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${length}: ${movie.title}`}>
    <div className="absolute inset-0 overflow-hidden rounded-3xl" aria-hidden="true">
      <img src={useBackdrop ? backdrop : movie.imgCover} alt="" loading={index === 0 ? 'eager' : 'lazy'} className={`h-full w-full scale-110 object-cover blur-xl ${useBackdrop ? 'opacity-30' : 'opacity-25'}`} onError={() => setBackdropFailed(true)} />
      <div className="absolute inset-0 bg-cinema-background/80" />
    </div>
    <AnimatePresence mode="wait" initial={false}>
      {index === activeIndex && <m.div key={movie.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: MOTION_DURATION.quick, ease: EASE_OUT }} className="relative grid min-h-[560px] items-center gap-5 p-5 sm:min-h-[380px] sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-8 sm:p-8 lg:min-h-[420px] lg:grid-cols-[210px_minmax(0,1fr)]">
        <Poster movie={movie} loading={index === 0 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : undefined} className="mx-auto w-32 border border-cinema-border shadow-clay-sm sm:mx-0 sm:w-full" />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-300">Now showing</p>
          <h1 className="mt-2 font-display text-3xl leading-tight text-white sm:text-4xl lg:text-5xl">{movie.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-neutral-200">
            <span className="rounded-xl border border-cinema-border bg-cinema-raised px-3 py-1 text-xs">{movie.genre}</span>
            <span>{config.duration} min</span>
          </div>
          <p className="mt-4 tabular-nums text-lg font-semibold text-cinema-accent">{`₱${config.price.toLocaleString('en-PH')}`} <span className="text-sm font-normal text-neutral-200">per ticket</span></p>
          <p className="mt-3 inline-flex rounded-xl border border-cinema-border bg-cinema-raised px-3 py-2 text-xs font-medium text-neutral-100">{nextLabel}</p>
          <div className="mt-5">
            <ClayButton onClick={() => onSelect(movie)}>Book Now</ClayButton>
          </div>
        </div>
      </m.div>}
    </AnimatePresence>
  </div>
}

export function HeroCarousel({ movies, onSelect, now }) {
  const slides = useMemo(() => movies.slice(0, CAROUSEL_SLIDE_COUNT), [movies])
  const reducedMotion = usePrefersReducedMotion()
  const autoplay = useMemo(() => Autoplay({
    delay: AUTOPLAY_DELAY_MS,
    stopOnMouseEnter: true,
    stopOnFocusIn: true,
    stopOnInteraction: false,
  }), [])
  const plugins = useMemo(() => reducedMotion ? [] : [autoplay], [autoplay, reducedMotion])
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: slides.length > 1 }, plugins)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [autoplayPaused, setAutoplayPaused] = useState(reducedMotion)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const today = getLocalDateString(now)
  const dates = useMemo(() => getScreeningDates(now), [now])
  const nextShowings = useMemo(() => slides.map((movie) => getNextShowtime(dates, MOVIE_CONFIG[movie.id].showtimes, now)), [dates, now, slides])

  useEffect(() => {
    const firstImage = slides[0]?.imgCover
    if (!firstImage) return undefined
    const preload = document.createElement('link')
    preload.rel = 'preload'
    preload.as = 'image'
    preload.href = firstImage
    preload.fetchPriority = 'high'
    document.head.appendChild(preload)
    return () => preload.remove()
  }, [slides])

  useEffect(() => {
    if (!emblaApi) return undefined
    const updateSelected = () => setSelectedIndex(emblaApi.selectedScrollSnap())
    updateSelected()
    emblaApi.on('select', updateSelected)
    return () => emblaApi.off('select', updateSelected)
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return undefined
    const updateVisibility = () => {
      const plugin = emblaApi.plugins().autoplay
      if (document.hidden) {
        plugin?.stop()
        setAutoplayPaused(true)
      } else if (!reducedMotion && !hovered && !focused) {
        plugin?.play()
        setAutoplayPaused(false)
      }
    }
    document.addEventListener('visibilitychange', updateVisibility)
    updateVisibility()
    return () => document.removeEventListener('visibilitychange', updateVisibility)
  }, [emblaApi, focused, hovered, reducedMotion])

  const pauseAutoplay = useCallback(() => {
    emblaApi?.plugins().autoplay?.stop()
    setAutoplayPaused(true)
  }, [emblaApi])
  const resumeAutoplay = useCallback((focusIsLeaving = false) => {
    if (reducedMotion || document.hidden || hovered || (focused && !focusIsLeaving)) return
    emblaApi?.plugins().autoplay?.play()
    setAutoplayPaused(false)
  }, [emblaApi, focused, hovered, reducedMotion])
  const onMouseEnter = () => {
    setHovered(true)
    pauseAutoplay()
  }
  const onMouseLeave = () => {
    setHovered(false)
    if (!focused) {
      emblaApi?.plugins().autoplay?.play()
      setAutoplayPaused(reducedMotion)
    }
  }
  const onFocusCapture = () => {
    setFocused(true)
    pauseAutoplay()
  }
  const onBlurCapture = (event) => {
    if (event.currentTarget.contains(event.relatedTarget)) return
    setFocused(false)
    if (!hovered) resumeAutoplay(true)
  }
  const onKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      emblaApi?.scrollPrev()
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      emblaApi?.scrollNext()
    }
  }

  return <ClayCard as="section" tabIndex={0} aria-label="Featured movies" aria-roledescription="carousel" className="hero-spotlight relative mb-9 overflow-hidden p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cinema-accent" onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} onFocusCapture={onFocusCapture} onBlurCapture={onBlurCapture} onKeyDown={onKeyDown}>
    <div ref={emblaRef} className="overflow-hidden">
      <div className="flex">
        {slides.map((movie, index) => <CarouselSlide key={movie.id} movie={movie} index={index} activeIndex={selectedIndex} length={slides.length} nextShowing={nextShowings[index]} today={today} onSelect={onSelect} />)}
      </div>
    </div>
    <div className="flex items-center justify-between gap-4 border-t border-cinema-border bg-cinema-background/90 px-4 py-3 sm:px-6">
      <div className="flex items-center gap-2" aria-label="Choose featured movie">
        {slides.map((movie, index) => <button key={movie.id} type="button" aria-label={`Go to slide ${index + 1}`} aria-current={index === selectedIndex ? 'true' : undefined} onClick={() => emblaApi?.scrollTo(index)} className="flex h-8 w-8 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent">
          <m.span animate={{ scaleX: index === selectedIndex ? 1.8 : 1 }} transition={{ duration: MOTION_DURATION.standard, ease: EASE_OUT }} className={`block h-2 w-3 rounded-full ${index === selectedIndex ? 'bg-cinema-accent' : 'bg-neutral-500'}`} />
        </button>)}
      </div>
      <p className="sr-only" aria-live="polite">{reducedMotion ? 'Carousel autoplay disabled by reduced motion preference.' : autoplayPaused ? 'Carousel autoplay paused.' : ''}</p>
      <div className="flex gap-2">
        <button type="button" aria-label="Previous featured movie" onClick={() => emblaApi?.scrollPrev()} className="flex h-10 w-10 items-center justify-center rounded-xl border border-cinema-border bg-cinema-raised text-neutral-100 hover-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent"><ArrowLeft className="h-5 w-5" aria-hidden="true" /></button>
        <button type="button" aria-label="Next featured movie" onClick={() => emblaApi?.scrollNext()} className="flex h-10 w-10 items-center justify-center rounded-xl border border-cinema-border bg-cinema-raised text-neutral-100 hover-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent"><ArrowRight className="h-5 w-5" aria-hidden="true" /></button>
      </div>
    </div>
  </ClayCard>
}
