import { Component, useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { EASE_OUT, MOTION_DURATION } from '../motion'

let youtubeApiPromise

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!youtubeApiPromise) {
    youtubeApiPromise = new Promise((resolve, reject) => {
      const previousCallback = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        previousCallback?.()
        resolve(window.YT)
      }
      const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]')
      if (!existingScript) {
        const script = document.createElement('script')
        script.src = 'https://www.youtube.com/iframe_api'
        script.onerror = () => reject(new Error('YouTube Player API failed to load'))
        document.head.appendChild(script)
      }
    }).catch((error) => {
      youtubeApiPromise = undefined
      throw error
    })
  }
  return youtubeApiPromise
}

function TrailerFallback({ movie, trailerId }) {
  return <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-cinema-background/90 p-4 text-center">
    <p className="text-sm font-semibold text-neutral-100">Trailer unavailable</p>
    <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(trailerId)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-cinema-border bg-cinema-raised px-4 text-sm font-semibold text-cinema-accent shadow-clay-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent">
      Watch {movie.title} on YouTube
    </a>
  </div>
}

function TrailerPlayerContent({ movie, trailerId, poster = movie.imgCover, autoplay = false }) {
  const [loaded, setLoaded] = useState(Boolean(autoplay))
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [failed, setFailed] = useState(false)
  const playerContainerRef = useRef(null)
  const playerRef = useRef(null)
  const timerRef = useRef(null)
  const mutedRef = useRef(muted)

  const fail = useCallback(() => {
    window.clearTimeout(timerRef.current)
    playerRef.current?.destroy()
    playerRef.current = null
    setReady(false)
    setPlaying(false)
    setFailed(true)
  }, [])

  const mountPlayer = useCallback(() => {
    if (loaded || failed || !trailerId) return
    setLoaded(true)
    setReady(false)
  }, [failed, loaded, trailerId])

  useEffect(() => {
    if (!loaded || failed) return undefined
    timerRef.current = window.setTimeout(fail, 5000)
    return () => window.clearTimeout(timerRef.current)
  }, [failed, fail, loaded])

  useEffect(() => {
    if (!loaded || failed || !playerContainerRef.current) return undefined
    let active = true
    const iframe = document.createElement('iframe')
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailerId)}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`
    iframe.title = `${movie.title} official trailer`
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture'
    iframe.allowFullscreen = true
    iframe.className = 'absolute inset-0 h-full w-full border-0'
    playerContainerRef.current.appendChild(iframe)
    loadYouTubeApi().then((youtube) => {
      if (!active) return
      playerRef.current = new youtube.Player(iframe, {
        events: {
          onReady: (event) => {
            if (!active) return
            window.clearTimeout(timerRef.current)
            setReady(true)
            event.target.mute()
            mutedRef.current = true
            setMuted(true)
            event.target.playVideo()
          },
          onStateChange: (event) => {
            if (!active) return
            const state = youtube.PlayerState
            setPlaying(event.data === state.PLAYING)
            if (event.data === state.ENDED) setPlaying(false)
          },
          onError: () => {
            if (active) fail()
          },
        },
      })
    }).catch(fail)
    return () => {
      active = false
      window.clearTimeout(timerRef.current)
      const player = playerRef.current
      playerRef.current = null
      player?.destroy()
      iframe.remove()
    }
  }, [fail, loaded, failed, movie.title, trailerId])

  useEffect(() => {
    mutedRef.current = muted
    if (!ready || !playerRef.current) return
    if (muted) playerRef.current.mute()
    else playerRef.current.unMute()
  }, [muted, ready])

  useEffect(() => {
    const stopPlayback = () => {
      playerRef.current?.pauseVideo()
      playerRef.current?.destroy()
      playerRef.current = null
      setLoaded(false)
      setReady(false)
      setPlaying(false)
    }
    const stopWhenHidden = () => {
      if (document.hidden) stopPlayback()
    }
    document.addEventListener('visibilitychange', stopWhenHidden)
    window.addEventListener('screenhouse:route-change', stopPlayback)
    window.addEventListener('pagehide', stopPlayback)
    return () => {
      document.removeEventListener('visibilitychange', stopWhenHidden)
      window.removeEventListener('screenhouse:route-change', stopPlayback)
      window.removeEventListener('pagehide', stopPlayback)
    }
  }, [])

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const togglePlayback = () => {
    if (!ready || !playerRef.current) return
    if (playing) playerRef.current.pauseVideo()
    else playerRef.current.playVideo()
  }

  return <div className="relative aspect-video overflow-hidden rounded-2xl border border-cinema-border bg-cinema-background shadow-clay-sm" aria-label={`${movie.title} trailer`}>
    <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
    {!loaded && !failed && <div className="absolute inset-0 flex items-center justify-center bg-cinema-background/35">
      <button type="button" onClick={mountPlayer} aria-label={`Play ${movie.title} trailer`} className="flex h-16 w-16 items-center justify-center rounded-full border border-cinema-border bg-cinema-raised text-cinema-accent shadow-clay focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cinema-accent" style={{ transition: `transform ${MOTION_DURATION.quick}s cubic-bezier(${EASE_OUT.join(',')}), opacity ${MOTION_DURATION.quick}s cubic-bezier(${EASE_OUT.join(',')})` }}>
        <Play className="ml-1 h-7 w-7" aria-hidden="true" fill="currentColor" />
      </button>
    </div>}
    {loaded && !failed && <div ref={playerContainerRef} className="absolute inset-0" />}
    {loaded && ready && !failed && <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/90 to-transparent px-3 pb-3 pt-8">
      <button type="button" onClick={togglePlayback} aria-label={playing ? 'Pause trailer' : 'Play trailer'} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-black/70 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent">
        {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
      </button>
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-white">Tap the speaker for sound</span>
        <button type="button" onClick={() => setMuted((value) => !value)} aria-label={muted ? 'Unmute trailer' : 'Mute trailer'} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-black/70 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent">
          {muted ? <VolumeX className="h-5 w-5" aria-hidden="true" /> : <Volume2 className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>
    </div>}
    {failed && <TrailerFallback movie={movie} trailerId={trailerId} />}
  </div>
}

class TrailerErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return <div className="relative aspect-video overflow-hidden rounded-2xl border border-cinema-border bg-cinema-background shadow-clay-sm">
        <img src={this.props.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <TrailerFallback movie={this.props.movie} trailerId={this.props.trailerId} />
      </div>
    }
    return this.props.children
  }
}

export function TrailerPlayer(props) {
  if (!props.trailerId) return null
  return <TrailerErrorBoundary {...props}>
    <TrailerPlayerContent {...props} />
  </TrailerErrorBoundary>
}
