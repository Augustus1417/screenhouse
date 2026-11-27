import { useEffect, useState } from 'react'
import { SHOWTIME_REFRESH_MS } from '../data/constants'

export function useNow() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const update = () => setNow(new Date())
    const intervalId = window.setInterval(update, SHOWTIME_REFRESH_MS)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  return now
}
