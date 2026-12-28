import { createContext, useContext } from 'react'

export const DailyMode = createContext(false)
export const useDailyMode = () => useContext(DailyMode)
