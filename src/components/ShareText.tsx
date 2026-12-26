import { useState } from 'react'
import { Button } from './ui'

/** Hands a text to the phone's share sheet, else the clipboard, else a box to copy it from. */
export function ShareText({ text, label, compact }: { text: string; label: string; compact?: boolean }) {
  // Remembered per text, so an edited one can be copied again.
  const [done, setDone] = useState<{ text: string; how: 'copied' | 'manual' } | null>(null)
  const state = done?.text === text ? done.how : 'idle'

  async function share() {
    // Phones have a share sheet. Elsewhere the clipboard is more useful.
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try {
        return await navigator.share({ text })
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      setDone({ text, how: 'copied' })
    } catch {
      setDone({ text, how: 'manual' }) // No clipboard without https, or permission was refused.
    }
  }

  return (
    <div className={compact ? 'contents' : 'flex w-full flex-col items-center gap-3'}>
      <Button variant={compact ? 'quiet' : 'primary'} onClick={() => void share()}>
        {state === 'copied' ? 'Copied!' : label}
      </Button>
      <span role="status" className="sr-only">{state === 'copied' ? 'Copied to the clipboard' : ''}</span>
      {state === 'manual' && (
        <label className="flex w-full flex-col gap-1 text-sm text-muted">
          Copy this text
          <textarea
            readOnly
            rows={text.split('\n').length}
            value={text}
            onFocus={(e) => e.target.select()}
            className="w-full rounded-lg bg-raised p-3 text-base text-cream"
          />
        </label>
      )}
    </div>
  )
}
