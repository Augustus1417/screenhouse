import movies from './movies.json'
import { SHOWTIMES, SCREENING_DAYS } from './constants'
import { getLocalDateString } from '../utils/showtimes'

function seedFor(id) {
  let seed = Number(id) >>> 0
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed
}

export const MOVIE_CONFIG = Object.fromEntries(movies.map((movie) => {
  const seed = seedFor(movie.id)
  return [movie.id, {
    duration: 90 + seed % 51,
    price: 250 + (seed % 7) * 40,
    description: `A ${movie.genre.toLowerCase()} film selected for the Screenhouse program.`,
    showtimes: SHOWTIMES,
  }]
}))

export function getScreeningDates(now = new Date()) {
  return Array.from({ length: SCREENING_DAYS }, (_, index) => {
    const date = new Date(now)
    date.setHours(12, 0, 0, 0)
    date.setDate(date.getDate() + index)
    return getLocalDateString(date)
  })
}
