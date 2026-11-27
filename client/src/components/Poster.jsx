import { useState } from 'react'
import { Film } from 'lucide-react'

export function Poster({ movie, className = '', loading = 'lazy', fetchPriority }) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  return (
    <div className={`relative aspect-[2/3] overflow-hidden rounded-3xl bg-cinema-surface ${className}`}>
      {!loaded && !failed && <div className="absolute inset-0 motion-safe:animate-pulse bg-neutral-800" aria-hidden="true" />}
      {failed ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-neutral-300" role="img" aria-label={`${movie.title} poster unavailable`}>
          <Film size={28} aria-hidden="true" /><span className="px-3 text-center text-xs">{movie.title}</span>
        </div>
      ) : (
        <img src={movie.imgCover} alt={`${movie.title} poster`} loading={loading} fetchPriority={fetchPriority} className={`h-full w-full object-cover transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
      )}
    </div>
  )
}
