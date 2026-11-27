import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ArrowRight, Trash2, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { ClayButton } from './ClayButton'
import { ClayCard } from './ClayCard'
import { Poster } from './Poster'
import movies from '../data/movies.json'
import { MOVIE_CONFIG } from '../data/movieConfig'
import { ROUTES, STORAGE_KEYS } from '../data/constants'
import { useNow } from '../state/useNow'
import { formatDateLabel, isShowtimePassed, parseShowtime } from '../utils/showtimes'
import { EASE_OUT, MOTION_DURATION } from '../motion'
import { toast } from 'sonner'

function readBookings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookings) || '[]')
    if (!Array.isArray(saved)) throw new TypeError('Saved bookings must be a list.')
    return { bookings: saved, error: false }
  } catch {
    return { bookings: [], error: true }
  }
}

function TicketCard({ booking, movie, isPast, onCancel }) {
  const config = movie ? MOVIE_CONFIG[movie.id] : null
  const total = config ? config.price * booking.seats.length : 0

  return <m.article layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: MOTION_DURATION.standard, ease: EASE_OUT }} className={isPast ? 'opacity-70' : ''}>
    <ClayCard className="overflow-hidden p-4 sm:p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_104px] gap-3 sm:grid-cols-[minmax(0,1fr)_132px] sm:gap-5">
        <div className="flex min-w-0 gap-3 sm:gap-4">
          {movie && <Poster movie={movie} className="w-14 shrink-0 self-start rounded-xl border border-cinema-border shadow-clay-sm sm:w-20" />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words font-display text-xl text-white sm:text-2xl">{movie?.title || 'Movie details unavailable'}</h2>
              {isPast && <span className="rounded-xl border border-cinema-border bg-cinema-raised px-2 py-1 text-xs font-semibold text-neutral-300">Past</span>}
            </div>
            <p className="mt-1 text-sm text-neutral-300">{formatDateLabel(booking.date)} · {booking.time}</p>
            <p className="mt-2 text-sm text-neutral-200"><span className="text-neutral-400">Seats:</span> {booking.seats.join(', ')}</p>
            <p className="mt-1 text-sm text-neutral-200"><span className="text-neutral-400">Tickets:</span> <span className="tabular-nums">{booking.seats.length}</span></p>
            <p className="mt-1 break-all text-xs text-neutral-400">Booking ref: {booking.reference}</p>
            <p className="mt-2 font-semibold tabular-nums text-cinema-accent">{`₱${total.toLocaleString('en-PH')}`}</p>
            {!isPast && <ClayButton variant="secondary" onClick={() => onCancel(booking)} icon={<Trash2 className="block h-4 w-4 shrink-0" />} className="mt-3 min-h-10 px-3 text-sm">
              Cancel booking
            </ClayButton>}
          </div>
        </div>
        <div className="relative flex flex-col items-center justify-center border-l border-dashed border-cinema-border pl-3 sm:pl-5">
          <span aria-hidden="true" className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-cinema-background" />
          {booking.reference
            ? <QRCodeSVG value={booking.reference} size={88} bgColor="transparent" fgColor="#f5f5f5" aria-label={`QR code for booking ${booking.reference}`} />
            : <span className="text-center text-xs text-neutral-400">QR unavailable</span>}
          <span className="mt-2 text-center text-xs font-medium text-neutral-300">Scan at entry</span>
        </div>
      </div>
    </ClayCard>
  </m.article>
}

function CancelBookingDialog({ booking, error, onClose, onConfirm }) {
  return <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: MOTION_DURATION.standard }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <m.section role="dialog" aria-modal="true" aria-labelledby="cancel-booking-title" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: MOTION_DURATION.standard, ease: EASE_OUT }} className="w-full max-w-md rounded-3xl border border-cinema-border bg-cinema-surface p-6 shadow-clay">
      <h2 id="cancel-booking-title" className="font-display text-2xl text-white">Cancel this booking?</h2>
      <p className="mt-2 text-sm text-neutral-300">{booking.reference} · {booking.seats.length} {booking.seats.length === 1 ? 'ticket' : 'tickets'}</p>
      <p className="mt-2 text-sm text-neutral-300">Your seats will be released when you cancel.</p>
      {error && <p role="alert" className="mt-3 text-sm text-neutral-200">Couldn’t cancel this booking. Check storage availability and try again.</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <ClayButton variant="secondary" onClick={onClose} icon={<X className="block h-4 w-4 shrink-0" />}>Keep booking</ClayButton>
        <ClayButton onClick={onConfirm} icon={<Trash2 className="block h-4 w-4 shrink-0" />}>Confirm cancel</ClayButton>
      </div>
    </m.section>
  </m.div>
}

export function MyBookingsPage() {
  const navigate = useNavigate()
  const now = useNow()
  const [saved, setSaved] = useState(readBookings)
  const [bookingToCancel, setBookingToCancel] = useState(null)
  const [cancelError, setCancelError] = useState(false)

  useEffect(() => {
    const refresh = () => setSaved(readBookings())
    window.addEventListener('storage', refresh)
    window.addEventListener('screenhouse:bookings-updated', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('screenhouse:bookings-updated', refresh)
    }
  }, [])

  const sortedBookings = useMemo(() => saved.bookings.map((booking) => ({
    booking,
    movie: movies.find((item) => item.id === booking.movieId),
    isPast: isShowtimePassed(booking.date, booking.time, now),
    timestamp: parseShowtime(booking.date, booking.time).getTime(),
  })).sort((a, b) => Number(a.isPast) - Number(b.isPast) || (a.isPast ? b.timestamp - a.timestamp : a.timestamp - b.timestamp)), [now, saved.bookings])

  const cancelBooking = () => {
    try {
      const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookings) || '[]')
      if (!Array.isArray(current)) throw new TypeError('Saved bookings must be a list.')
      const next = current.filter((item) => item.reference !== bookingToCancel.reference)
      localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(next))
      setSaved({ bookings: next, error: false })
      setBookingToCancel(null)
      setCancelError(false)
      window.dispatchEvent(new Event('screenhouse:bookings-updated'))
      toast.success('Booking cancelled. Your seats are available again.')
    } catch {
      setCancelError(true)
      toast.error('Couldn’t cancel the booking. Please try again.')
    }
  }

  return <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-10 sm:px-8 lg:px-12 xl:px-16">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl text-white sm:text-4xl">My Bookings</h1>
        <p className="mt-1 text-sm text-neutral-300">Tickets saved on this device.</p>
      </div>
      {!saved.error && sortedBookings.length > 0 && <p className="text-sm tabular-nums text-neutral-300">{sortedBookings.length} {sortedBookings.length === 1 ? 'booking' : 'bookings'}</p>}
    </div>

    {saved.error ? <ClayCard className="mt-6 max-w-2xl p-6">
      <h2 className="font-display text-xl text-white">Bookings couldn’t be loaded</h2>
      <p className="mt-2 text-sm text-neutral-300">Check browser storage access and try again.</p>
      <ClayButton onClick={() => setSaved(readBookings())} className="mt-5">Try again</ClayButton>
    </ClayCard> : sortedBookings.length === 0 ? <ClayCard className="mt-6 max-w-2xl p-6">
      <h2 className="font-display text-xl text-white">No bookings yet</h2>
      <p className="mt-2 text-sm text-neutral-300">Your saved tickets will appear here.</p>
      <ClayButton onClick={() => navigate(ROUTES.home)} icon={<ArrowRight className="block h-4 w-4 shrink-0" />} className="mt-5">Browse movies</ClayButton>
    </ClayCard> : <div className="mt-6 grid gap-4">
      <AnimatePresence initial={false}>
        {sortedBookings.map(({ booking, movie, isPast }) => <TicketCard key={booking.reference} booking={booking} movie={movie} isPast={isPast} onCancel={(item) => { setBookingToCancel(item); setCancelError(false) }} />)}
      </AnimatePresence>
    </div>}

    <AnimatePresence>
      {bookingToCancel && <CancelBookingDialog key="cancel-booking" booking={bookingToCancel} error={cancelError} onClose={() => setBookingToCancel(null)} onConfirm={cancelBooking} />}
    </AnimatePresence>
  </main>
}
