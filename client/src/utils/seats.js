import { SEAT_COLUMNS, SEAT_ROWS } from '../data/constants'

export const TOTAL_SEATS = SEAT_ROWS.length * SEAT_COLUMNS.length

export function seatId(row, number) {
  return `${row}${number}`
}

export function getOccupiedSeats(movieId, date, time, savedBookings) {
  const key = `${movieId}|${date}|${time}`
  let seed = 0
  for (const char of key) seed = (seed * 31 + char.charCodeAt(0)) >>> 0
  const occupied = new Set()
  SEAT_ROWS.forEach((row, rowIndex) => SEAT_COLUMNS.forEach((number) => {
    const value = (seed + rowIndex * 17 + number * 13 + row.charCodeAt(0)) % 19
    if (value === 0 || value === 7) occupied.add(seatId(row, number))
  }))
  savedBookings
    .filter((item) => item.movieId === movieId && item.date === date && item.time === time)
    .forEach((item) => item.seats.forEach((seat) => occupied.add(seat)))
  return occupied
}
