const endpoint = import.meta.env.VITE_ANALYTICS_URL as string | undefined
const siteId = import.meta.env.VITE_ANALYTICS_WEBSITE_ID as string | undefined

type EventProps = Record<string, string | number | boolean>

function send(type: 'pageview' | 'event', name?: string, data?: EventProps) {
  if (!endpoint || !siteId || typeof navigator === 'undefined' || typeof window === 'undefined') return
  const payload = {
    type: 'event',
    payload: {
      website: siteId,
      hostname: window.location.hostname,
      url: normalizeRoute(window.location.hash),
      name: type === 'pageview' ? undefined : name,
      data: type === 'event' ? data : undefined,
    },
  }
  const body = JSON.stringify(payload)
  if (navigator.sendBeacon?.(endpoint, new Blob([body], { type: 'application/json' }))) return
  void fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {})
}

/** Strips dynamic IDs, shared challenge codes, and creator handles before reporting. */
export function normalizeRoute(hash: string): string {
  const path = hash.replace(/^#\/?/, '').split('?')[0] ?? ''
  if (!path) return '/'
  if (path.startsWith('a/')) return '/a'
  if (path.startsWith('play/')) return '/play'
  if (path.startsWith('remix/')) return '/remix'
  if (path.startsWith('creator/')) return '/creator'
  if (path.startsWith('original/')) return '/original'
  if (path.startsWith('collection/')) return '/collection'
  if (path.startsWith('path/')) return '/path/lesson'
  return '/' + path.split('/')[0]
}

export function trackRouteView() {
  send('pageview')
}

export function trackEvent(name: string, data?: EventProps) {
  send('event', name, data)
}
