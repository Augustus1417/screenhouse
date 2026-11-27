import { useEffect, useReducer } from 'react'
import BookingContext from './bookingContextValue'
import { STORAGE_KEYS } from '../data/constants'

const INITIAL_BOOKING = {
  movieId: null,
  date: '',
  time: '',
  seats: [],
  customer: { name: '', email: '' },
  reference: '',
  confirmedAt: '',
  emailStatus: 'idle',
}

function loadDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.draft) || 'null')
    return saved ? {
      ...INITIAL_BOOKING,
      ...saved,
      customer: { ...INITIAL_BOOKING.customer, ...saved.customer },
      emailStatus: saved.emailStatus === 'sending' ? 'pending' : saved.emailStatus || INITIAL_BOOKING.emailStatus,
    } : INITIAL_BOOKING
  } catch {
    return INITIAL_BOOKING
  }
}

function reducer(state, action) {
  switch (action.type) {
    case 'selectMovie':
      return state.movieId === action.movieId ? state : { ...INITIAL_BOOKING, movieId: action.movieId }
    case 'setDate':
      return { ...state, date: action.date, time: '', seats: [] }
    case 'setTime':
      return { ...state, time: action.time, seats: [] }
    case 'toggleSeat':
      if (action.occupied) return state
      return { ...state, seats: state.seats.includes(action.seat) ? state.seats.filter((seat) => seat !== action.seat) : [...state.seats, action.seat] }
    case 'setCustomer':
      return { ...state, customer: { ...state.customer, [action.key]: action.value } }
    case 'confirm':
      return { ...state, ...action.booking }
    case 'setEmailStatus':
      return { ...state, emailStatus: action.status }
    case 'reset':
      return INITIAL_BOOKING
    default:
      return state
  }
}

export function BookingProvider({ children }) {
  const [booking, dispatch] = useReducer(reducer, undefined, loadDraft)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify(booking))
    } catch {
      // Booking remains usable for this tab if storage is unavailable.
    }
  }, [booking])
  return <BookingContext.Provider value={{ booking, dispatch }}>{children}</BookingContext.Provider>
}

