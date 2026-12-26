import { useSyncExternalStore } from 'react'

/** Hash routes keep the phone's back button working without a router or server rules. */
const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export const useRoute = () =>
  useSyncExternalStore(subscribe, () => window.location.hash.replace(/^#\/?/, ''))
