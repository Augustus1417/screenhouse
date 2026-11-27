import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Clapperboard, Film, LoaderCircle, Menu, Search, Ticket, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { AnimatePresence, LazyMotion, MotionConfig, m, useMotionValue, useSpring, useTransform } from 'motion/react'
import { Drawer } from 'vaul'
import { Toaster, toast } from 'sonner'
import { ClayButton } from './components/ClayButton'
import { ClayCard } from './components/ClayCard'
import { MovieCard } from './components/MovieCard'
import { MyBookingsPage } from './components/MyBookingsPage'
import { Poster } from './components/Poster'
import movies from './data/movies.json'
import { AD_CONFIG } from './data/adConfig'
import { MOVIE_CONFIG, getScreeningDates } from './data/movieConfig'
import { getTrailerId } from './data/trailerConfig'
import { ALL_GENRES, BOOKING_STEPS, EMAIL_STATUS, LOW_SEAT_AVAILABILITY_RATIO, ROUTES, SEAT_COLUMNS, SEAT_ROWS, STORAGE_KEYS } from './data/constants'
import { BookingProvider } from './state/BookingContext'
import { useBooking } from './state/useBooking'
import { useNow } from './state/useNow'
import { formatDateLabel, getLocalDateString, getNextShowtime, isShowtimePassed } from './utils/showtimes'
import { getOccupiedSeats, seatId, TOTAL_SEATS } from './utils/seats'
import { EASE_DRAWER_CSS, EASE_OUT, MOTION_DURATION } from './motion'
import { isEmailConfigured, sendBookingEmail } from './services/emailService'

const money = (amount) => `₱${amount.toLocaleString('en-PH')}`
const dateLabel = formatDateLabel
const HeroCarousel = lazy(() => import('./components/HeroCarousel').then((module) => ({ default: module.HeroCarousel })))
const TrailerPlayer = lazy(() => import('./components/TrailerPlayer').then((module) => ({ default: module.TrailerPlayer })))

function canAutoplayTrailer() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  const connection = navigator.connection
  return !connection?.saveData
    && !['slow-2g', '2g'].includes(connection?.effectiveType)
    && !(connection?.rtt >= 1000)
    && !(connection?.downlink > 0 && connection.downlink < 0.5)
}

function useTrailerAutoplayAllowed() {
  const [allowed, setAllowed] = useState(canAutoplayTrailer)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const connection = navigator.connection
    const update = () => setAllowed(canAutoplayTrailer())
    mediaQuery.addEventListener('change', update)
    connection?.addEventListener?.('change', update)
    return () => {
      mediaQuery.removeEventListener('change', update)
      connection?.removeEventListener?.('change', update)
    }
  }, [])

  return allowed
}

function Header() {
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [bookingCount, setBookingCount] = useState(() => readSavedBookings().length)
  const isHome = location.pathname === ROUTES.home
  const isBookings = location.pathname === ROUTES.bookings

  useEffect(() => {
    const updateScrollState = () => setScrolled(window.scrollY > 8)
    const refreshBookingCount = () => setBookingCount(readSavedBookings().length)
    updateScrollState()
    window.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('storage', refreshBookingCount)
    window.addEventListener('screenhouse:bookings-updated', refreshBookingCount)
    return () => {
      window.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('storage', refreshBookingCount)
      window.removeEventListener('screenhouse:bookings-updated', refreshBookingCount)
    }
  }, [])

  const focusSearch = () => {
    if (isHome) document.getElementById('movie-search')?.focus()
    else navigate(ROUTES.home)
  }

  return (
    <header className={`sticky top-0 z-40 w-full bg-cinema-background ${scrolled ? 'border-b border-cinema-border shadow-clay-sm' : 'border-b border-transparent'}`}>
      <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-4 py-3 sm:px-8 lg:px-12 xl:px-16">
        <Link to={ROUTES.home} className="flex shrink-0 items-center gap-2 text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cinema-accent">
          <Clapperboard className="h-6 w-6 text-cinema-accent" aria-hidden="true" />
          <span className="font-display text-2xl tracking-wide">Screenhouse</span>
        </Link>
        <nav aria-label="Main navigation" className="ml-auto hidden items-center gap-7 md:flex">
          <SearchButton onClick={focusSearch} />
          <NavigationItem to={ROUTES.home} active={isHome}>Now Showing</NavigationItem>
          <NavigationItem to={ROUTES.bookings} active={isBookings} count={bookingCount}>My Bookings</NavigationItem>
        </nav>
        <div className="flex items-center gap-2">
          <SearchButton onClick={focusSearch} className="md:hidden" />
          <Drawer.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Drawer.Trigger className="flex h-10 w-10 items-center justify-center rounded-xl text-neutral-200 hover-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent md:hidden" aria-label="Open navigation menu">
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Drawer.Trigger>
            <Drawer.Portal>
              <Drawer.Overlay className="fixed inset-0 z-40 bg-black/70 md:hidden" />
              <Drawer.Content style={{ '--drawer-ease': EASE_DRAWER_CSS }} className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl border border-cinema-border bg-cinema-surface p-5 md:hidden">
                <Drawer.Title className="mb-5 font-display text-xl text-white">Screenhouse</Drawer.Title>
                <nav aria-label="Mobile navigation" className="grid gap-2">
                  <Link onClick={() => setMenuOpen(false)} to={ROUTES.home} className={`rounded-2xl px-4 py-3 text-sm font-semibold ${isHome ? 'bg-cinema-accent text-neutral-950' : 'text-neutral-100 hover-surface'}`}>Now Showing</Link>
                  <Link onClick={() => setMenuOpen(false)} to={ROUTES.bookings} className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold ${isBookings ? 'bg-cinema-accent text-neutral-950' : 'text-neutral-100 hover-surface'}`}>
                    My Bookings
                    {bookingCount > 0 && <span className={`tabular-nums ${isBookings ? 'text-neutral-900' : 'text-neutral-300'}`}>{bookingCount}</span>}
                  </Link>
                </nav>
                <Drawer.Close className="mt-4 min-h-11 w-full rounded-2xl border border-cinema-border text-sm font-semibold text-neutral-100 focus-visible:outline-2 focus-visible:outline-cinema-accent">Close menu</Drawer.Close>
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>
        </div>
      </div>
    </header>
  )
}

function SearchButton({ onClick, className = '' }) {
  return <button type="button" onClick={onClick} aria-label="Search movies" className={`flex h-10 w-10 items-center justify-center rounded-xl text-neutral-200 hover-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent ${className}`}>
    <Search className="h-5 w-5" aria-hidden="true" />
  </button>
}

function NavigationItem({ to, active, count, children }) {
  return <Link to={to} aria-current={active ? 'page' : undefined} className={`relative flex min-h-10 items-center gap-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cinema-accent ${active ? 'text-white' : 'text-neutral-300 hover-white'}`}>
    {children}
    {count > 0 &&     <span className="rounded-xl bg-cinema-raised px-2 py-0.5 text-xs tabular-nums text-neutral-200">{count}</span>}
    {active && <m.span layoutId="active-navigation-indicator" initial={false} transition={{ duration: MOTION_DURATION.standard, ease: EASE_OUT }} className="absolute inset-x-0 -bottom-2 h-0.5 rounded-full bg-cinema-accent" />}
  </Link>
}

function HomePage() {
  const navigate = useNavigate()
  const { dispatch } = useBooking()
  const now = useNow()
  const today = getLocalDateString(now)
  const dates = useMemo(() => getScreeningDates(now), [now])
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState(ALL_GENRES)
  const [sort, setSort] = useState('featured')
  const [gridEntered, setGridEntered] = useState(false)
  const [savedBookings, setSavedBookings] = useState(() => readSavedBookings())
  const [failedAds, setFailedAds] = useState({ left: false, right: false })
  useEffect(() => {
    const refresh = () => setSavedBookings(readSavedBookings())
    window.addEventListener('storage', refresh)
    window.addEventListener('screenhouse:bookings-updated', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('screenhouse:bookings-updated', refresh)
    }
  }, [])
  const genres = useMemo(() => {
    const counts = new Map()
    movies.forEach((movie) => counts.set(movie.genre, (counts.get(movie.genre) || 0) + 1))
    return [{ name: ALL_GENRES, count: movies.length }, ...Array.from(counts, ([name, count]) => ({ name, count }))]
  }, [])
  const movieSchedules = useMemo(() => {
    return movies.map((movie) => {
      const showtimes = MOVIE_CONFIG[movie.id].showtimes
      const todayShowing = getNextShowtime([today], showtimes, now)
      const nextShowing = getNextShowtime(dates, showtimes, now)
      const occupiedSeats = nextShowing ? getOccupiedSeats(movie.id, nextShowing.date, nextShowing.time, savedBookings) : null
      return {
        movie,
        todayShowing,
        nextShowing,
        remainingRatio: occupiedSeats ? (TOTAL_SEATS - occupiedSeats.size) / TOTAL_SEATS : null,
      }
    })
  }, [dates, now, savedBookings, today])
  const scheduleByMovieId = useMemo(() => new Map(movieSchedules.map((details) => [details.movie.id, details])), [movieSchedules])
  const filtered = useMemo(() => {
    const result = movies.filter((movie) => movie.title.toLowerCase().includes(query.trim().toLowerCase()) && (genre === ALL_GENRES || movie.genre === genre))
    if (sort === 'duration') result.sort((a, b) => MOVIE_CONFIG[a.id].duration - MOVIE_CONFIG[b.id].duration)
    if (sort === 'duration-longest') result.sort((a, b) => MOVIE_CONFIG[b.id].duration - MOVIE_CONFIG[a.id].duration)
    if (sort === 'price') result.sort((a, b) => MOVIE_CONFIG[a.id].price - MOVIE_CONFIG[b.id].price)
    if (sort === 'price-highest') result.sort((a, b) => MOVIE_CONFIG[b.id].price - MOVIE_CONFIG[a.id].price)
    return result
  }, [query, genre, sort])
  const selectMovie = (movie) => {
    dispatch({ type: 'selectMovie', movieId: movie.id })
    navigate(ROUTES.schedule(movie.id))
  }
  const resetFilters = () => {
    setQuery('')
    setGenre(ALL_GENRES)
    setSort('featured')
  }
  const hideFailedAd = (side) => setFailedAds((current) => current[side] ? current : { ...current, [side]: true })
  const adGridColumns = failedAds.left
    ? failedAds.right
      ? 'min-[1440px]:grid-cols-1'
      : 'min-[1440px]:grid-cols-[minmax(0,1fr)_200px]'
    : failedAds.right
      ? 'min-[1440px]:grid-cols-[200px_minmax(0,1fr)]'
      : 'min-[1440px]:grid-cols-[200px_minmax(0,1fr)_200px]'
  return (
    <main id="movies" className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-8 text-left sm:px-8 sm:py-10 lg:px-12 xl:px-16">
      <Suspense fallback={<ClayCard as="section" aria-label="Featured movie loading" className="mb-9 grid min-h-[560px] items-center gap-5 p-5 sm:min-h-[380px] sm:grid-cols-[160px_minmax(0,1fr)] sm:p-8 lg:min-h-[420px] lg:grid-cols-[210px_minmax(0,1fr)]">
        <Poster movie={movies[0]} loading="eager" fetchPriority="high" className="mx-auto w-32 border border-cinema-border shadow-clay-sm sm:mx-0 sm:w-full" />
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-300">Now showing</p><p className="mt-2 font-display text-3xl text-white sm:text-4xl">{movies[0].title}</p></div>
      </ClayCard>}>
        <HeroCarousel movies={movies} onSelect={selectMovie} now={now} />
      </Suspense>
      <section aria-label="Browse movies">
        <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_auto]">
          <label className="relative block">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden="true" />
            <input id="movie-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search movies by title" className="h-11 w-full rounded-2xl border border-cinema-border bg-cinema-raised pl-10 pr-3 text-sm text-neutral-100 shadow-clay-pressed placeholder:text-neutral-400 focus:border-cinema-accent focus:outline-none focus:ring-2 focus:ring-cinema-accent" aria-label="Search movies by title" />
          </label>
          <label>
            <span className="sr-only">Sort movies</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)} className="h-11 w-full rounded-2xl border border-cinema-border bg-cinema-raised px-3 text-sm text-neutral-100 shadow-clay-pressed focus:border-cinema-accent focus:outline-none focus:ring-2 focus:ring-cinema-accent">
              <option value="featured">Sort: Featured</option><option value="duration">Duration: shortest</option><option value="duration-longest">Duration: longest</option><option value="price">Price: lowest</option><option value="price-highest">Price: highest</option>
            </select>
          </label>
          <button onClick={resetFilters} className="min-h-11 rounded-2xl border border-cinema-border px-4 text-sm text-neutral-300 hover-surface focus-visible:outline-2 focus-visible:outline-cinema-accent">Reset</button>
        </div>
        <div className="mb-8 overflow-x-auto pb-2" aria-label="Filter by genre">
          <div className="flex w-max gap-2">
            {genres.map(({ name, count }) => <button key={name} type="button" aria-pressed={genre === name} onClick={() => setGenre(name)} className={`min-h-10 whitespace-nowrap rounded-xl border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent ${genre === name ? 'border-cinema-accent bg-cinema-accent text-neutral-950 shadow-clay-pressed' : 'border-cinema-border bg-cinema-raised text-neutral-100 shadow-clay-sm hover-border'}`}>
              {name} <span className={`ml-1 tabular-nums ${genre === name ? 'text-neutral-800' : 'text-neutral-300'}`}>{count}</span>
            </button>)}
          </div>
        </div>
        <h2 className="mb-4 font-display text-2xl text-white">Now showing</h2>
        {filtered.length ? (
          <div className={`grid items-start gap-6 ${adGridColumns}`}>
            {!failedAds.left && <SideBanner side="left" ad={AD_CONFIG.left} onError={hideFailedAd} />}
            <m.div layout className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-6 gap-y-8">
              <AnimatePresence mode="popLayout">
                {filtered.map((movie, index) => {
                  const details = scheduleByMovieId.get(movie.id)
                  return <m.div key={movie.id} layout initial={{ opacity: 0, y: gridEntered ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: gridEntered ? MOTION_DURATION.quick : MOTION_DURATION.standard, delay: gridEntered ? 0 : Math.min(index, 11) * 0.035, ease: EASE_OUT }} onAnimationComplete={index === Math.min(filtered.length - 1, 11) ? () => setGridEntered(true) : undefined}>
                    <MovieCard {...details} onSelect={selectMovie} today={today} />
                  </m.div>
                })}
              </AnimatePresence>
            </m.div>
            {!failedAds.right && <SideBanner side="right" ad={AD_CONFIG.right} onError={hideFailedAd} />}
          </div>
        ) : (
          <ClayCard className="px-6 py-14 text-center">
            <Film className="mx-auto mb-3 text-neutral-400" size={28} aria-hidden="true" />
            <h2 className="font-display text-xl text-white">No movies found</h2>
            <p className="mt-1 text-sm text-neutral-400">Try another title or reset your filters.</p>
            <button onClick={resetFilters} className="mt-4 rounded-2xl px-4 py-2 text-sm font-semibold text-cinema-accent hover-underline">Reset filters</button>
          </ClayCard>
        )}
      </section>
    </main>
  )
}

function SideBanner({ side, ad, onError }) {
  return <m.aside
    aria-label={`${side} advertisement`}
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.2, ease: EASE_OUT }}
    className="side-ad-sticky relative aspect-[1/3] w-[200px] hidden min-[1440px]:block"
  >
    <ClayCard as="div" className="absolute inset-0 overflow-hidden border-0 p-0 ring-1 ring-cinema-border">
      <a href={ad.href} target="_blank" rel="sponsored noopener noreferrer" className="block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-cinema-accent">
        <img src={ad.image} alt={ad.alt} loading="lazy" className="block h-full w-full object-cover" onError={() => onError(side)} />
      </a>
    </ClayCard>
  </m.aside>
}

function NotFoundPage() {
  return <main className="mx-auto flex w-full max-w-[1600px] flex-1 items-center px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
    <ClayCard className="mx-auto w-full max-w-xl p-8 text-center">
      <Film className="mx-auto mb-4 text-cinema-accent" size={30} aria-hidden="true" />
      <h1 className="font-display text-3xl text-white">Page not found</h1>
      <p className="mt-2 text-sm text-neutral-300">That page isn’t part of the Screenhouse ticket flow.</p>
      <Link to={ROUTES.home} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-2xl bg-cinema-accent px-5 font-semibold text-neutral-950 shadow-clay-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent">
        Back to movies
      </Link>
    </ClayCard>
  </main>
}

function Progress({ active, movie }) {
  const navigate = useNavigate()
  const routes = [
    ROUTES.home,
    ROUTES.schedule(movie?.id),
    ROUTES.seats(movie?.id),
    ROUTES.details,
    ROUTES.confirmation,
  ]

  return (
    <nav aria-label="Booking progress" className="col-span-full mb-2 w-full">
      <div className="mb-4 h-2 w-full overflow-hidden rounded-xl bg-cinema-raised shadow-clay-pressed"><m.div className="h-full origin-left rounded-xl bg-cinema-accent" initial={false} animate={{ scaleX: (active - 1) / (BOOKING_STEPS.length - 1) }} transition={{ duration: MOTION_DURATION.standard, ease: EASE_OUT }} /></div>
      <ol className="grid w-full grid-cols-5">
        {BOOKING_STEPS.map((step, index) => {
          const number = index + 1
          const complete = number < active
          const current = number === active
          const contents = <>
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-xl text-xs shadow-clay-sm ${complete || current ? 'bg-cinema-accent text-neutral-950 shadow-clay-pressed' : 'bg-cinema-raised text-neutral-200'}`}>{complete ? <Check size={14} aria-hidden="true" /> : number}</span>
            <span>{step}</span>
          </>
          return <m.li layout key={step} transition={{ duration: MOTION_DURATION.standard, ease: EASE_OUT }} aria-current={current ? 'step' : undefined} className={`min-w-0 border-b-2 text-xs sm:text-sm ${current ? 'border-cinema-accent text-white' : complete ? 'border-cinema-accent text-neutral-300' : 'border-cinema-border text-neutral-400'}`}>
            {complete
              ? <button type="button" onClick={() => navigate(routes[index])} aria-label={`Go back to ${step}`} className="flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-center focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent">{contents}</button>
              : <div className="flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-center">{contents}</div>}
          </m.li>
        })}
      </ol>
    </nav>
  )
}

function BookingLayout({ active, children, continueAction }) {
  const { booking } = useBooking()
  const movie = movies.find((item) => item.id === booking.movieId)
  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-24 pt-8 sm:px-8 sm:pt-10 lg:px-12 xl:px-16">
      <div className="grid w-full grid-cols-1 items-start gap-x-6 gap-y-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Progress active={active} movie={movie} />
        <div className="w-full min-w-0">{children}</div>
        {movie && <aside className="sticky top-20 hidden w-full lg:block"><YourBookingPanel booking={booking} movie={movie} continueAction={continueAction} /></aside>}
      </div>
      {movie && <MobileBookingDrawer booking={booking} movie={movie} continueAction={continueAction} />}
    </main>
  )
}

function AnimatedPrice({ amount, className = '' }) {
  const source = useMotionValue(amount)
  const spring = useSpring(source, { stiffness: 650, damping: 48 })
  const displayPrice = useTransform(spring, (value) => money(Math.round(value)))
  useEffect(() => source.set(amount), [amount, source])
  return <m.span className={`inline-block min-w-28 text-right tabular-nums ${className}`}>{displayPrice}</m.span>
}

function YourBookingPanel({ booking, movie, continueAction }) {
  const config = MOVIE_CONFIG[movie.id]
  const total = booking.seats.length * config.price
  return <ClayCard aria-label="Your booking" className="p-5">
    <h2 className="font-display text-xl text-white">Your booking</h2>
    <div className="mt-4 flex gap-3">
      <Poster movie={movie} className="w-16 shrink-0 border border-cinema-border" />
      <div className="min-w-0"><p className="font-semibold text-white">{movie.title}</p><p className="mt-1 text-sm text-neutral-300">{movie.genre} · {config.duration} min</p><p className="mt-2 text-sm tabular-nums text-cinema-accent">{money(config.price)} / ticket</p></div>
    </div>
    <dl className="mt-5 space-y-3 border-t border-cinema-border pt-4 text-sm">
      <SummaryRow label="Date" value={booking.date ? dateLabel(booking.date) : 'Choose a date'} />
      <SummaryRow label="Time" value={booking.time || 'Choose a time'} />
      <SummaryRow label="Seats" value={booking.seats.length ? booking.seats.join(', ') : 'None selected'} />
      <SummaryRow label="Tickets" value={String(booking.seats.length)} />
    </dl>
    <div className="mt-4 flex justify-between border-t border-cinema-border pt-4 font-semibold"><span>Total</span><AnimatedPrice amount={total} className="text-cinema-accent" /></div>
    {continueAction && <>
      <ClayButton disabled={continueAction.disabled} onClick={continueAction.onContinue} className="mt-5 w-full disabled:cursor-not-allowed disabled:bg-neutral-700 disabled:text-neutral-300">Continue</ClayButton>
      <p className="mt-2 text-center text-xs text-neutral-300">{continueAction.helper}</p>
    </>}
  </ClayCard>
}

function MobileBookingDrawer({ booking, movie, continueAction }) {
  const total = booking.seats.length * MOVIE_CONFIG[movie.id].price
  return <Drawer.Root>
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-cinema-border bg-cinema-raised p-3 shadow-clay lg:hidden">
      <div className={`grid items-center gap-x-3 ${continueAction ? 'grid-cols-[minmax(0,1fr)_auto]' : 'grid-cols-1'}`}>
        <Drawer.Trigger className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-2xl border border-cinema-border px-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent">
          <span className="min-w-0"><span className="block truncate text-xs text-neutral-300">Your booking · {booking.seats.length} {booking.seats.length === 1 ? 'seat' : 'seats'}</span><AnimatedPrice amount={total} className="text-left font-semibold text-cinema-accent" /></span>
          <span className="shrink-0 text-xs font-semibold text-neutral-100">View summary</span>
        </Drawer.Trigger>
        {continueAction && <ClayButton disabled={continueAction.disabled} onClick={continueAction.onContinue} className="min-h-11 px-4 text-sm disabled:cursor-not-allowed disabled:bg-neutral-700 disabled:text-neutral-300">Continue</ClayButton>}
        {continueAction && <p className="col-span-full mt-1 text-center text-xs text-neutral-300">{continueAction.helper}</p>}
      </div>
    </div>
    <Drawer.Portal>
      <Drawer.Overlay className="fixed inset-0 z-40 bg-black/70 lg:hidden" />
      <Drawer.Content style={{ '--drawer-ease': EASE_DRAWER_CSS }} className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl border border-cinema-border bg-cinema-surface p-5 lg:hidden">
        <Drawer.Title className="mb-4 font-display text-xl text-white">Your booking</Drawer.Title>
        <YourBookingPanel booking={booking} movie={movie} />
        <Drawer.Close className="mt-4 min-h-11 w-full rounded-2xl border border-cinema-border text-sm font-semibold text-neutral-100 focus-visible:outline-2 focus-visible:outline-cinema-accent">Close summary</Drawer.Close>
      </Drawer.Content>
    </Drawer.Portal>
  </Drawer.Root>
}

function SchedulePage() {
  const { movieId } = useParams()
  const movie = movies.find((item) => String(item.id) === movieId)
  const { booking, dispatch } = useBooking()
  const navigate = useNavigate()
  const now = useNow()
  const dates = getScreeningDates(now)
  const today = getLocalDateString(now)
  const config = movie ? MOVIE_CONFIG[movie.id] : undefined
  const movieIdValue = movie?.id
  const trailerId = getTrailerId(movie?.id)
  const autoplayTrailer = useTrailerAutoplayAllowed()
  const savedBookings = readSavedBookings()
  const pickedDate = booking.date
  const pickedTime = booking.time
  const noMoreShowingsToday = config ? config.showtimes.every((time) => isShowtimePassed(today, time, now)) : false
  const nextDate = dates.find((date) => date > today) ?? dates[0]
  const bookingDateInRange = booking.date >= dates[0] && booking.date <= dates[dates.length - 1]
  useEffect(() => {
    if (!movieIdValue) return
    if (booking.date && !bookingDateInRange) {
      dispatch({ type: 'setDate', date: today })
      return
    }
    if (noMoreShowingsToday && (!booking.date || booking.date === today)) {
      dispatch({ type: 'setDate', date: nextDate })
      return
    }
    if (booking.date === today && booking.time && isShowtimePassed(booking.date, booking.time, now)) {
      toast.error('That showing has already started. Please pick another time.')
      dispatch({ type: 'setDate', date: booking.date })
    }
  }, [booking.date, booking.time, bookingDateInRange, dispatch, movieIdValue, noMoreShowingsToday, nextDate, now, today])
  if (!movie || !config) return <Navigate to={ROUTES.home} replace />
  const next = () => {
    if (!pickedDate || !pickedTime) return
    if (isShowtimePassed(pickedDate, pickedTime, new Date())) {
      toast.error('That showing has already started. Please pick another time.')
      dispatch({ type: 'setDate', date: pickedDate })
      return
    }
    navigate(ROUTES.seats(movie.id))
  }
  const schedulePassed = Boolean(pickedDate && pickedTime && isShowtimePassed(pickedDate, pickedTime, now))
  const canContinue = Boolean(pickedDate && pickedTime && !schedulePassed)
  const continueHelper = schedulePassed
    ? 'That showtime has passed. Choose another time.'
    : !pickedDate
      ? 'Choose a date to continue.'
      : !pickedTime
        ? 'Choose a time to continue.'
        : 'Your showtime is selected.'
  const continueAction = { disabled: !canContinue, helper: continueHelper, onContinue: next }
  const selectedStyle = 'border-cinema-accent bg-cinema-accent text-neutral-950 shadow-clay-pressed'
  const unselectedStyle = 'border-cinema-border bg-cinema-raised text-neutral-100 shadow-clay-sm hover-border'

  return <BookingLayout active={2} continueAction={continueAction}>
    <div className="mb-5 flex w-full items-center gap-3">
      <button onClick={() => navigate(ROUTES.home)} aria-label="Back to movies" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-cinema-border text-neutral-300 hover-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent"><ArrowLeft size={18} aria-hidden="true" /></button>
      <div className="min-w-0">
        <h1 className="font-display text-2xl text-white sm:text-3xl">Choose a showtime</h1>
        <p className="truncate text-sm text-neutral-300">Select a date and time for {movie.title}.</p>
      </div>
    </div>

    <ClayCard className="relative isolate mb-7 w-full overflow-hidden p-0">
      <div aria-hidden="true" className="absolute inset-0 scale-105 bg-cover bg-center opacity-20 blur-2xl" style={{ backgroundImage: `url("${movie.imgCover}")` }} />
      <div aria-hidden="true" className="absolute inset-0 bg-cinema-background/85" />
      <div className={`relative grid w-full items-start gap-5 p-4 sm:p-6 ${trailerId ? 'lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]' : ''}`}>
        {trailerId && <div className="w-full">
          <Suspense fallback={<div aria-hidden="true" className="aspect-video w-full rounded-2xl border border-cinema-border bg-cinema-surface shadow-clay-sm" />}>
            <TrailerPlayer movie={movie} trailerId={trailerId} autoplay={autoplayTrailer} />
          </Suspense>
        </div>}
        <div className="w-full min-w-0">
          <h2 className="font-display text-2xl leading-tight text-white sm:text-3xl">{movie.title}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-neutral-200">
            <span className="rounded-xl border border-cinema-border bg-cinema-raised px-3 py-1 text-xs">{movie.genre}</span>
            <span>{config.duration} min</span>
          </div>
          <p className="mt-4 tabular-nums text-lg font-semibold text-cinema-accent">{money(config.price)} <span className="text-sm font-normal text-neutral-200">per ticket</span></p>
          <p className="mt-3 text-sm leading-6 text-neutral-200">{config.description}</p>
        </div>
      </div>
    </ClayCard>

    <section className="w-full [contain:paint]">
      <h2 className="mb-3 text-sm font-semibold text-neutral-100">Screening date</h2>
      <div className="flex w-full min-w-0 snap-x snap-mandatory gap-2 overflow-x-auto pb-2">
        {dates.map((date) => {
          const dateValue = new Date(`${date}T12:00:00`)
          const weekday = dateValue.toLocaleDateString('en-PH', { weekday: 'short' })
          const dayNumber = dateValue.getDate()
          const selected = pickedDate === date
          const isToday = date === today
          return <button key={date} type="button" onClick={() => dispatch({ type: 'setDate', date })} aria-pressed={selected} className={`flex min-h-20 min-w-20 snap-start flex-col items-center justify-center rounded-xl border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent ${selected ? selectedStyle : unselectedStyle}`}>
            <span className="text-xs font-medium">{weekday}</span>
            <span className="text-lg font-semibold tabular-nums">{dayNumber}</span>
            {isToday && <span className={`text-[10px] font-semibold ${selected ? 'text-neutral-800' : 'text-neutral-300'}`}>Today</span>}
            <span className="sr-only">{selected ? 'Selected' : ''}</span>
          </button>
        })}
      </div>
    </section>

    <section className="mt-6 w-full">
      <h2 className="mb-3 text-sm font-semibold text-neutral-100">Screening time</h2>
      {noMoreShowingsToday && pickedDate === today && <p className="mb-3 rounded-2xl border border-cinema-border bg-cinema-raised px-4 py-3 text-sm text-neutral-200">No more showings today. Try another date.</p>}
      {!pickedDate
        ? <p className="rounded-2xl border border-dashed border-cinema-border px-4 py-5 text-sm text-neutral-300">Choose a date to see showtimes.</p>
        : <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-2">
          {config.showtimes.map((time) => {
            const passed = isShowtimePassed(pickedDate, time, now)
            const occupied = getOccupiedSeats(movie.id, pickedDate, time, savedBookings)
            const fewSeats = (TOTAL_SEATS - occupied.size) / TOTAL_SEATS < LOW_SEAT_AVAILABILITY_RATIO
            const selected = !passed && pickedTime === time
            return <button key={time} type="button" disabled={passed} onClick={() => dispatch({ type: 'setTime', time })} aria-pressed={selected} className={`flex min-h-14 flex-col items-center justify-center rounded-xl border px-3 py-2 text-sm font-medium tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent ${passed ? 'cursor-not-allowed border-neutral-800 bg-neutral-800 text-neutral-400 shadow-none' : selected ? selectedStyle : unselectedStyle}`}>
              <span className="flex items-center gap-2">{time}{selected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}</span>
              {passed ? <span className="text-xs">Passed</span> : fewSeats && <span className={`text-xs ${selected ? 'text-neutral-800' : 'text-neutral-300'}`}>Few seats</span>}
            </button>
          })}
        </div>}
    </section>
  </BookingLayout>
}

function SeatPage() {
  const { movieId } = useParams()
  const { booking, dispatch } = useBooking()
  const navigate = useNavigate()
  const now = useNow()
  const movie = movies.find((item) => String(item.id) === movieId)
  const pastBookings = readSavedBookings()
  const showtimePassed = Boolean(booking.date && booking.time && isShowtimePassed(booking.date, booking.time, now))
  const redirectHandled = useRef(false)
  useEffect(() => {
    if (!movie || !showtimePassed) return
    if (!redirectHandled.current) {
      toast.error('That showing has already started. Please pick another time.')
      redirectHandled.current = true
    }
    navigate(ROUTES.schedule(movie.id), { replace: true })
  }, [movie, navigate, showtimePassed])
  if (!movie) return <Navigate to={ROUTES.home} replace />
  if (!booking.date || !booking.time || booking.movieId !== movie.id) return <Navigate to={ROUTES.schedule(movie.id)} replace />
  if (showtimePassed) return null
  const occupied = getOccupiedSeats(movie.id, booking.date, booking.time, pastBookings)
  const toggleSeat = (seat) => dispatch({ type: 'toggleSeat', seat, occupied: occupied.has(seat) })
  const continueAction = {
    disabled: booking.seats.length === 0,
    helper: booking.seats.length ? 'Continue to your details.' : 'Select at least one seat to continue.',
    onContinue: () => {
      if (isShowtimePassed(booking.date, booking.time, new Date())) {
        toast.error('That showing has already started. Please pick another time.')
        navigate(ROUTES.schedule(movie.id))
        return
      }
      navigate(ROUTES.details)
    },
  }
  return <BookingLayout active={3} continueAction={continueAction}>
    <ClayButton variant="secondary" onClick={() => navigate(ROUTES.schedule(movie.id))} icon={<ArrowLeft className="h-4 w-4 shrink-0" />} className="mb-4 min-h-10 px-3 text-sm">Back to showtime</ClayButton>
    <h1 className="font-display text-3xl text-white">Choose your seats</h1>
    <p className="mt-1 text-sm text-neutral-400">{dateLabel(booking.date)} <span aria-hidden="true">·</span> {booking.time}</p>
    <ClayCard className="mt-7 w-full p-4 sm:p-7">
      <div className="mx-auto mb-8 max-w-lg rounded-t-3xl border-t-4 border-neutral-500 pt-2 text-center text-xs uppercase tracking-[0.28em] text-neutral-300 shadow-[0_18px_32px_-24px_rgba(231,181,74,0.9)]">Screen</div>
      <div className="max-w-full overflow-x-auto pb-2" role="region" aria-label="Cinema seating map" tabIndex={0}>
      <div className="mx-auto w-fit space-y-2" aria-label="Cinema seating layout">
        {SEAT_ROWS.map((row) => <div key={row} className="flex items-center gap-2">
          <span className="w-5 text-center text-xs text-neutral-400">{row}</span>
          {SEAT_COLUMNS.map((column) => {
            const seat = seatId(row, column)
            const isOccupied = occupied.has(seat)
            const isSelected = booking.seats.includes(seat)
            return <span key={seat} className={column === 7 ? 'ml-3 flex' : 'flex'}>
              <m.button type="button" disabled={isOccupied} onClick={() => toggleSeat(seat)} whileTap={isOccupied ? undefined : { scale: 0.92 }} transition={{ type: 'spring', stiffness: 520, damping: 26 }} aria-pressed={isSelected} aria-label={`Row ${row} seat ${column}, ${isOccupied ? 'occupied' : isSelected ? 'selected' : 'available'}`} className={`flex h-10 w-10 items-center justify-center rounded-xl border p-0 text-xs font-medium tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent ${isOccupied ? 'cursor-not-allowed border-neutral-800 bg-neutral-800 text-neutral-400 shadow-none' : isSelected ? 'border-cinema-accent bg-cinema-accent text-neutral-950 shadow-clay-pressed' : 'border-neutral-600 bg-cinema-raised text-neutral-100 shadow-clay-sm hover-border-strong'} active:scale-100`}>{isOccupied ? <X className="m-0 block h-4 w-4 shrink-0 leading-none" aria-hidden="true" /> : isSelected ? <Check className="m-0 block h-4 w-4 shrink-0 leading-none" aria-hidden="true" /> : column}</m.button>
            </span>
          })}
        </div>)}
      </div>
      </div>
      <div className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-neutral-400" aria-label="Seat legend">
        <span className="flex items-center gap-2"><i className="h-4 w-4 rounded-xl border border-neutral-600 bg-cinema-raised shadow-clay-sm" />Available</span>
        <span className="flex items-center gap-2"><i className="flex h-4 w-4 items-center justify-center rounded-xl bg-cinema-accent text-neutral-950"><Check size={12} aria-hidden="true" /></i>Selected</span>
        <span className="flex items-center gap-2"><i className="flex h-4 w-4 items-center justify-center rounded-xl bg-neutral-800 text-neutral-300"><X size={12} aria-hidden="true" /></i>Occupied</span>
      </div>
    </ClayCard>
  </BookingLayout>
}

function readSavedBookings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookings) || '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function SummaryRow({ label, value }) {
  return <div className="flex justify-between gap-4"><dt className="text-neutral-400">{label}</dt><m.dd key={value} initial={{ opacity: 0.6 }} animate={{ opacity: 1 }} transition={{ duration: 0.15, ease: EASE_OUT }} className="text-right text-neutral-100">{value}</m.dd></div>
}

function CustomerPage() {
  const { booking, dispatch } = useBooking()
  const navigate = useNavigate()
  const formRef = useRef(null)
  const movie = movies.find((item) => item.id === booking.movieId)
  const [errors, setErrors] = useState({})
  const [storageError, setStorageError] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  if (!movie || !booking.date || !booking.time || !booking.seats.length) return <Navigate to={ROUTES.home} replace />
  const config = MOVIE_CONFIG[movie.id]
  const update = (key, value) => {
    dispatch({ type: 'setCustomer', key, value })
    setErrors((previous) => ({ ...previous, [key]: '' }))
  }
  const submit = (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!booking.customer.name.trim()) nextErrors.name = 'Enter your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(booking.customer.email.trim())) nextErrors.email = 'Enter a valid email, e.g. name@example.com.'
    setErrors(nextErrors)
    if (!Object.keys(nextErrors).length) setShowConfirm(true)
  }
  const nameMissing = !booking.customer.name.trim()
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(booking.customer.email.trim())
  const continueAction = {
    disabled: nameMissing || !emailValid,
    helper: nameMissing
      ? 'Enter your name to continue.'
      : !emailValid
        ? 'Enter a valid email address to continue.'
        : 'Continue to review your booking.',
    onContinue: () => formRef.current?.requestSubmit(),
  }
  return <BookingLayout active={4} continueAction={continueAction}>
    <ClayButton variant="secondary" onClick={() => navigate(ROUTES.seats(movie.id))} icon={<ArrowLeft className="h-4 w-4 shrink-0" />} className="mb-4 min-h-10 px-3 text-sm">Back to seats</ClayButton>
    <h1 className="font-display text-3xl text-white">Your details</h1>
    <p className="mt-1 text-sm text-neutral-400">We’ll include these on your booking confirmation.</p>
    <div className="mt-6 w-full">
      <ClayCard as="form" ref={formRef} onSubmit={submit} className="w-full space-y-4 p-5">
        <label className="block text-sm font-medium text-neutral-200">Full name
          <input value={booking.customer.name} onChange={(event) => update('name', event.target.value)} autoComplete="name" className={`mt-2 h-11 w-full rounded-2xl border bg-cinema-raised px-3 text-neutral-100 shadow-clay-pressed focus:outline-none focus:ring-2 ${errors.name ? 'border-neutral-500 focus:ring-neutral-400' : 'border-cinema-border focus:border-cinema-accent focus:ring-cinema-accent'}`} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} />
          {errors.name && <span id="name-error" className="mt-1 block text-sm text-neutral-300">{errors.name}</span>}
        </label>
        <label className="block text-sm font-medium text-neutral-200">Email address
          <input type="email" value={booking.customer.email} onChange={(event) => update('email', event.target.value)} autoComplete="email" className={`mt-2 h-11 w-full rounded-2xl border bg-cinema-raised px-3 text-neutral-100 shadow-clay-pressed focus:outline-none focus:ring-2 ${errors.email ? 'border-neutral-500 focus:ring-neutral-400' : 'border-cinema-border focus:border-cinema-accent focus:ring-cinema-accent'}`} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} />
          {errors.email && <span id="email-error" className="mt-1 block text-sm text-neutral-300">{errors.email}</span>}
        </label>
      </ClayCard>
    </div>
    <AnimatePresence>{showConfirm && <ConfirmationModal key="confirm-booking" booking={booking} movie={movie} config={config} storageError={storageError} onClose={() => setShowConfirm(false)} onConfirm={() => {
      if (isShowtimePassed(booking.date, booking.time, new Date())) {
        setShowConfirm(false)
        toast.error('That showing has already started. Please pick another time.')
        navigate(ROUTES.schedule(movie.id))
        return
      }
      const saved = readSavedBookings()
      const reference = `SH-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
      const confirmed = {
        ...booking,
        reference,
        confirmedAt: new Date().toISOString(),
        emailStatus: isEmailConfigured() ? EMAIL_STATUS.pending : EMAIL_STATUS.notConfigured,
      }
      try {
        localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify([...saved, confirmed]))
      } catch {
        setStorageError(true)
        return
      }
      window.dispatchEvent(new Event('screenhouse:bookings-updated'))
      setStorageError(false)
      dispatch({ type: 'confirm', booking: confirmed })
      setShowConfirm(false)
      navigate(ROUTES.confirmation)
    }} />}</AnimatePresence>
  </BookingLayout>
}

function ConfirmationModal({ booking, movie, config, storageError, onClose, onConfirm }) {
  return <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: MOTION_DURATION.standard }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <ClayCard as={m.section} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: MOTION_DURATION.standard, ease: EASE_OUT }} role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-md p-5">
      <div className="flex items-start justify-between"><div><h2 id="confirm-title" className="font-display text-2xl text-white">Confirm your booking?</h2><p className="mt-1 text-sm text-neutral-400">Check the details before you reserve.</p></div><button onClick={onClose} aria-label="Close confirmation" className="flex h-9 w-9 items-center justify-center rounded-2xl text-neutral-400 hover-muted focus-visible:outline-2 focus-visible:outline-cinema-accent"><X size={18} /></button></div>
      <div className="my-5 rounded-2xl border border-cinema-border p-4"><p className="font-semibold text-white">{movie.title}</p><p className="mt-1 text-sm text-neutral-300">{dateLabel(booking.date)} · {booking.time}</p><p className="mt-1 text-sm text-neutral-300">{booking.seats.join(', ')} · {booking.customer.name}</p><p className="mt-3 tabular-nums font-semibold text-cinema-accent">{money(booking.seats.length * config.price)}</p></div>
      {storageError && <p role="alert" className="mb-4 text-sm text-neutral-300">Your booking could not be saved on this device. Check your browser storage settings and try again.</p>}
      <div className="flex justify-end gap-3"><button onClick={onClose} className="min-h-11 rounded-2xl border border-cinema-border px-4 text-sm text-neutral-200 hover-muted focus-visible:outline-2 focus-visible:outline-cinema-accent">Edit details</button><button onClick={onConfirm} className="min-h-11 rounded-2xl bg-cinema-accent px-4 text-sm font-semibold text-neutral-950 hover-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinema-accent">Confirm booking</button></div>
    </ClayCard>
  </m.div>
}

function TicketStub({ booking, movie, config }) {
  return <ClayCard as={m.article} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: MOTION_DURATION.page, ease: EASE_OUT }} className="relative grid overflow-hidden md:grid-cols-[minmax(0,1fr)_220px]">
    <div className="p-5 sm:p-7">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-400"><Ticket size={16} className="text-cinema-accent" /> Screenhouse · Admission</div>
      <h2 className="mt-5 font-display text-3xl leading-tight text-white">{movie.title}</h2>
      <p className="mt-1 text-sm text-neutral-400">{movie.genre} · {config.duration} min</p>
      <div className="my-5 grid grid-cols-2 gap-4 border-y border-cinema-border py-4 text-sm">
        <div><p className="text-xs uppercase tracking-wide text-neutral-400">Date</p><p className="mt-1 text-neutral-100">{dateLabel(booking.date)}</p></div>
        <div><p className="text-xs uppercase tracking-wide text-neutral-400">Time</p><p className="mt-1 tabular-nums text-neutral-100">{booking.time}</p></div>
        <div><p className="text-xs uppercase tracking-wide text-neutral-400">Seats</p><p className="mt-1 text-neutral-100">{booking.seats.join(', ')}</p></div>
        <div><p className="text-xs uppercase tracking-wide text-neutral-400">Tickets</p><p className="mt-1 tabular-nums text-neutral-100">{booking.seats.length}</p></div>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs uppercase tracking-wide text-neutral-400">Booking reference</p><p className="mt-1 font-mono text-lg font-semibold tracking-wider text-white">{booking.reference}</p></div><p className="tabular-nums text-lg font-semibold text-cinema-accent">{money(booking.seats.length * config.price)}</p></div>
      <p className="mt-4 text-sm text-neutral-400">Booked for {booking.customer.name}</p>
    </div>
    <div className="relative flex flex-col items-center justify-center border-t border-dashed border-neutral-600 p-6 md:border-l md:border-t-0">
      <span aria-hidden="true" className="absolute -top-3 left-1/2 h-6 w-6 -translate-x-1/2 rounded-full bg-cinema-background md:hidden" />
      <span aria-hidden="true" className="absolute -left-3 top-1/2 hidden h-6 w-6 -translate-y-1/2 rounded-full bg-cinema-background md:block" />
      <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: MOTION_DURATION.standard, delay: 0.12 }} className="rounded-2xl bg-white p-3"><QRCodeSVG value={booking.reference} size={144} level="M" aria-label={`QR code for booking ${booking.reference}`} /></m.div>
      <p className="mt-3 text-xs text-neutral-400">Scan at the cinema</p>
    </div>
  </ClayCard>
}

function EmailDeliveryStatus({ status, email, onRetry }) {
  return <section aria-live="polite" className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm text-neutral-100">
    {status === EMAIL_STATUS.sending && <p className="flex items-center gap-2 text-sm text-neutral-100"><LoaderCircle size={17} className="motion-safe:animate-spin" aria-hidden="true" />Sending…</p>}
    {status === EMAIL_STATUS.sent && <p>Confirmation sent to <strong className="break-all">{email}</strong></p>}
    {status === EMAIL_STATUS.failed && <p>Couldn't send the email</p>}
    {status === EMAIL_STATUS.notConfigured && <p className="text-xs text-neutral-300">Email delivery isn't configured.</p>}
    {status === EMAIL_STATUS.failed && <ClayButton onClick={onRetry} variant="secondary" className="min-h-10 px-4 text-sm">Retry</ClayButton>}
  </section>
}

function ConfirmationPage() {
  const { booking, dispatch } = useBooking()
  const navigate = useNavigate()
  const emailRequest = useRef(null)
  const movie = movies.find((item) => item.id === booking.movieId)
  const config = movie ? MOVIE_CONFIG[movie.id] : undefined
  const deliverEmail = useCallback(async () => {
    if (!booking.reference) return
    if (emailRequest.current) return emailRequest.current
    if (!isEmailConfigured()) {
      dispatch({ type: 'setEmailStatus', status: EMAIL_STATUS.notConfigured })
      return
    }

    const request = sendBookingEmail(booking)
    emailRequest.current = request
    dispatch({ type: 'setEmailStatus', status: EMAIL_STATUS.sending })
    try {
      await request
      dispatch({ type: 'setEmailStatus', status: EMAIL_STATUS.sent })
      toast.success(`Email sent to ${booking.customer.email}`)
    } catch (error) {
      console.error('EmailJS delivery failed:', {
        status: error?.status ?? 'unknown',
        text: error?.text ?? error?.message ?? 'Unknown error',
      })
      dispatch({ type: 'setEmailStatus', status: EMAIL_STATUS.failed })
      toast.error('Couldn’t send the email. You can retry from this page.')
    } finally {
      emailRequest.current = null
    }
  }, [booking, dispatch])

  useEffect(() => {
    if (!booking.reference) return
    if (booking.emailStatus === EMAIL_STATUS.idle) {
      dispatch({ type: 'setEmailStatus', status: isEmailConfigured() ? EMAIL_STATUS.pending : EMAIL_STATUS.notConfigured })
      return
    }
    if (booking.emailStatus === EMAIL_STATUS.pending) void deliverEmail()
  }, [booking.emailStatus, booking.reference, deliverEmail, dispatch])

  if (!movie || !booking.reference || !config) return <Navigate to={ROUTES.home} replace />

  const startOver = () => {
    dispatch({ type: 'reset' })
    navigate(ROUTES.home)
  }
  return <BookingLayout active={5}>
    <EmailDeliveryStatus status={booking.emailStatus} email={booking.customer.email} onRetry={deliverEmail} />
    <TicketStub booking={booking} movie={movie} config={config} />
    <div className="mt-6 flex w-full justify-start"><ClayButton icon={<ArrowLeft className="h-4 w-4 shrink-0" />} onClick={startOver}>Return to movies</ClayButton></div>
  </BookingLayout>
}

function getRouteStep(pathname) {
  if (pathname.endsWith('/schedule')) return 2
  if (pathname.endsWith('/seats')) return 3
  if (pathname === ROUTES.details) return 4
  if (pathname === ROUTES.confirmation) return 5
  return 1
}

function BookingRoutes() {
  const location = useLocation()
  const activeStep = getRouteStep(location.pathname)
  const [routeTransition, setRouteTransition] = useState({ pathname: location.pathname, step: activeStep, direction: 1 })
  const previousPathname = useRef(location.pathname)
  useEffect(() => {
    document.title = getDocumentTitle(location.pathname)
    if (previousPathname.current !== location.pathname) {
      window.dispatchEvent(new Event('screenhouse:route-change'))
      window.scrollTo(0, 0)
      previousPathname.current = location.pathname
    }
  }, [location.pathname])
  let direction = routeTransition.direction
  if (routeTransition.pathname !== location.pathname) {
    direction = activeStep >= routeTransition.step ? 1 : -1
    setRouteTransition({ pathname: location.pathname, step: activeStep, direction })
  }

  return <div className="flex min-h-screen flex-col bg-cinema-background text-neutral-100">
    <Header />
    <Toaster position="top-right" theme="dark" toastOptions={{ classNames: { toast: 'rounded-3xl border border-cinema-border bg-cinema-raised text-neutral-100 shadow-clay' } }} />
    <AnimatePresence mode="wait" initial={false}>
      <m.div key={location.pathname} initial={{ opacity: 0, x: direction * 16, scale: 0.98 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: direction * -16 }} transition={{ duration: MOTION_DURATION.page, ease: EASE_OUT }}>
        <Routes location={location}>
          <Route path={ROUTES.home} element={<HomePage />} />
          <Route path={ROUTES.bookings} element={<MyBookingsPage />} />
          <Route path="/movie/:movieId/schedule" element={<SchedulePage />} />
          <Route path="/movie/:movieId/seats" element={<SeatPage />} />
          <Route path={ROUTES.details} element={<CustomerPage />} />
          <Route path={ROUTES.confirmation} element={<ConfirmationPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </m.div>
    </AnimatePresence>
    <Footer />
  </div>
}

function getDocumentTitle(pathname) {
  if (pathname === ROUTES.home) return 'Screenhouse Cinemas | Movie Tickets'
  if (pathname === ROUTES.bookings) return 'My Bookings · Screenhouse'
  if (pathname.endsWith('/schedule')) return 'Showtime Selection · Screenhouse'
  if (pathname.endsWith('/seats')) return 'Seat Selection · Screenhouse'
  if (pathname === ROUTES.details) return 'Your Details · Screenhouse'
  if (pathname === ROUTES.confirmation) return 'Booking Confirmation · Screenhouse'
  return 'Page Not Found · Screenhouse'
}

function Footer() {
  return <footer className="mt-auto border-t border-cinema-border">
    <div className="mx-auto grid w-full max-w-[1600px] gap-6 px-4 py-7 sm:px-8 md:grid-cols-[1fr_auto_auto] md:items-center lg:px-12 xl:px-16">
      <div>
        <Link to={ROUTES.home} className="inline-flex items-center gap-2 font-display text-lg tracking-wide text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cinema-accent">
          <Clapperboard className="h-5 w-5 text-cinema-accent" aria-hidden="true" />
          Screenhouse
        </Link>
        <p className="mt-2 max-w-md text-sm text-neutral-300">Browse current films and book your seats.</p>
      </div>
      <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link to={ROUTES.home} className="text-neutral-300 hover-white focus-visible:outline-2 focus-visible:outline-cinema-accent">Now Showing</Link>
        <Link to={ROUTES.bookings} className="text-neutral-300 hover-white focus-visible:outline-2 focus-visible:outline-cinema-accent">My Bookings</Link>
      </nav>
    </div>
  </footer>
}

export default function App() {
  return <MotionConfig reducedMotion="user"><LazyMotion features={() => import('./motionFeatures.js').then((module) => module.default)}><BookingProvider><BrowserRouter><BookingRoutes /></BrowserRouter></BookingProvider></LazyMotion></MotionConfig>
}
