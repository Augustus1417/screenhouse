import { ClayButton } from './ClayButton'
import { ClayCard } from './ClayCard'
import { Poster } from './Poster'
import { MOVIE_CONFIG } from '../data/movieConfig'
import { LOW_SEAT_AVAILABILITY_RATIO } from '../data/constants'
import { formatDateLabel } from '../utils/showtimes'

const money = (amount) => `₱${amount.toLocaleString('en-PH')}`

export function MovieCard({ movie, onSelect, today, todayShowing, nextShowing, remainingRatio }) {
  const config = MOVIE_CONFIG[movie.id]
  return <ClayCard as="article" className="movie-card group min-w-0 p-4">
    <button onClick={() => onSelect(movie)} className="block w-full bg-transparent text-left shadow-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cinema-accent" aria-label={`View showtimes for ${movie.title}`}>
      <Poster movie={movie} className="movie-poster mb-4 border border-cinema-border shadow-clay-sm" />
      <h3 className="line-clamp-2 min-h-14 px-2 font-display text-lg leading-7 text-neutral-100 group-hover-white">{movie.title}</h3>
    </button>
    <p className="mt-1 px-2 text-sm text-neutral-400">{movie.genre} <span aria-hidden="true">·</span> {config.duration} min</p>
    <div className="mt-3 flex flex-wrap gap-2 px-2">
      {todayShowing
        ? <span className="rounded-xl border border-cinema-border bg-cinema-raised px-2.5 py-1 text-xs text-neutral-100">Next showing · {todayShowing.time}</span>
        : <span className="rounded-xl border border-cinema-border bg-cinema-raised px-2.5 py-1 text-xs text-neutral-200">No more showings today</span>}
      {!todayShowing && nextShowing && nextShowing.date !== today && <span className="rounded-xl border border-cinema-border bg-cinema-raised px-2.5 py-1 text-xs text-neutral-300">Next · {formatDateLabel(nextShowing.date)} · {nextShowing.time}</span>}
      {remainingRatio !== null && remainingRatio < LOW_SEAT_AVAILABILITY_RATIO && <span className="rounded-xl border border-cinema-border px-2.5 py-1 text-xs font-semibold text-neutral-100">Few seats left</span>}
    </div>
    <div className="mt-3 flex items-center justify-between gap-2 px-2">
      <span className="tabular-nums text-sm font-semibold text-cinema-accent">{money(config.price)}</span>
      <ClayButton onClick={() => onSelect(movie)} className="min-h-10 px-3 text-sm">Book now</ClayButton>
    </div>
  </ClayCard>
}