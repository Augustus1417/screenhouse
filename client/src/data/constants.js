export const STORAGE_KEYS = {
  draft: 'screenhouse.booking-draft.v1',
  bookings: 'screenhouse.bookings.v1',
}

export const EMAIL_STATUS = {
  idle: 'idle',
  pending: 'pending',
  sending: 'sending',
  sent: 'sent',
  failed: 'failed',
  notConfigured: 'not-configured',
}

export const ROUTES = {
  home: '/',
  schedule: (movieId) => `/movie/${movieId}/schedule`,
  seats: (movieId) => `/movie/${movieId}/seats`,
  details: '/details',
  confirmation: '/confirmation',
  bookings: '/bookings',
}

export const BOOKING_STEPS = ['Movie', 'Schedule', 'Seats', 'Details', 'Confirmation']
export const SEAT_ROWS = 'ABCDEFGHIJ'.split('')
export const SEAT_COLUMNS = Array.from({ length: 12 }, (_, index) => index + 1)
export const SHOWTIMES = ['11:00 AM', '1:30 PM', '4:15 PM', '7:30 PM', '9:45 PM']
export const SCREENING_DAYS = 5
export const SHOWTIME_REFRESH_MS = 45000
export const CAROUSEL_SLIDE_COUNT = 5
export const LOW_SEAT_AVAILABILITY_RATIO = 0.2
export const ALL_GENRES = 'All'

