import emailjs from '@emailjs/browser'
import movies from '../data/movies.json'
import { MOVIE_CONFIG } from '../data/movieConfig'

const EMAIL_QR_URL = 'https://media.istockphoto.com/id/1347277582/vector/qr-code-sample-for-smartphone-scanning-on-white-background.jpg?s=612x612&w=0&k=20&c=6e6Xqb1Wne79bJsWpyyNuWfkrUgNhXR4_UYj3i_poc0='

const formatPeso = (amount) => `₱${amount.toLocaleString('en-PH')}`

export function isEmailConfigured() {
  return Boolean(import.meta.env.VITE_EMAILJS_SERVICE_ID && import.meta.env.VITE_EMAILJS_TEMPLATE_ID && import.meta.env.VITE_EMAILJS_PUBLIC_KEY)
}

export function sendBookingEmail(booking) {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY
  if (!serviceId || !templateId || !publicKey) {
    return Promise.reject(new Error('EmailJS configuration is missing.'))
  }

  const movie = movies.find((item) => item.id === booking.movieId)
  if (!movie) return Promise.reject(new Error(`Movie ${booking.movieId} was not found.`))
  const showDate = new Date(`${booking.date}T12:00:00`).toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })
  const templateParams = {
    to_email: booking.customer.email,
    to_name: booking.customer.name,
    movie_title: movie.title,
    show_date: showDate,
    show_time: booking.time,
    seats: booking.seats.join(', '),
    ticket_count: booking.seats.length,
    total: formatPeso(booking.seats.length * MOVIE_CONFIG[movie.id].price),
    booking_ref: booking.reference,
    qr_url: EMAIL_QR_URL,
  }

  return emailjs.send(serviceId, templateId, templateParams, { publicKey })
}
