export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatDateLabel(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })
}

export function parseShowtime(dateString, timeString) {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString)
  const timeParts = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(timeString)
  if (!dateParts || !timeParts) throw new RangeError('Showtime must use YYYY-MM-DD and h:mm AM/PM formats.')

  const [, yearText, monthText, dayText] = dateParts
  const [, hourText, minuteText, meridiem] = timeParts
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const hour12 = Number(hourText)
  const minute = Number(minuteText)
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour12 < 1 || hour12 > 12 || minute > 59) {
    throw new RangeError('Showtime date or time is out of range.')
  }

  const hour = (hour12 % 12) + (meridiem.toUpperCase() === 'PM' ? 12 : 0)
  const showtime = new Date(year, month - 1, day, hour, minute, 0, 0)
  if (showtime.getFullYear() !== year || showtime.getMonth() !== month - 1 || showtime.getDate() !== day) {
    throw new RangeError('Showtime date is out of range.')
  }
  return showtime
}

export function isShowtimePassed(dateString, timeString, now = new Date()) {
  return parseShowtime(dateString, timeString).getTime() <= now.getTime()
}

export function getNextShowtime(dates, showtimes, now = new Date()) {
  for (const date of dates) {
    for (const time of showtimes) {
      if (!isShowtimePassed(date, time, now)) return { date, time }
    }
  }
  return null
}
