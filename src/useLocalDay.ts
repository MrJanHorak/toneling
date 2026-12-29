import { useEffect, useState } from 'react'
import { localDay } from './game/daily'

export function useLocalDay() {
  const [day, setDay] = useState(() => localDay())
  useEffect(() => {
    const check = () => setDay(localDay())
    const timer = window.setInterval(check, 60000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return day
}
