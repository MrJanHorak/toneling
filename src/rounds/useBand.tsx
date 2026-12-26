import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { engine } from '../audio/engine'
import type { Score } from '../audio/types'
import { Guide } from '../components/Toneling'
import { Button } from '../components/ui'

/**
 * Loads the sampled instruments for a round. `trouble` replaces the round while they can't be
 * had. With `simple`, players may go on with plain synth sounds instead.
 */
export function useBand({ simple, needed = true }: { simple: boolean; needed?: boolean }): {
  loading: boolean
  /** Fits a score to the instruments there are. */
  arrange: (score: Score) => Score
  trouble: ReactNode
} {
  const [band, setBand] = useState<'loading' | 'ready' | 'error' | 'synth'>(needed ? 'loading' : 'ready')
  useEffect(() => {
    if (band !== 'loading') return
    let current = true
    engine.loadBand().then(
      () => current && setBand('ready'),
      (error: unknown) => {
        console.error('SoundFont could not load', error)
        if (current) setBand('error')
      },
    )
    return () => void (current = false)
  }, [band])

  const secure = window.isSecureContext
  return {
    loading: band === 'loading',
    arrange: (score) => (band === 'synth' ? { ...score, band: undefined } : score),
    trouble: band === 'error' && (
      <div className="flex flex-col gap-4">
        <Guide mood="encouraging" title="The band didn’t show up">
          {secure ? 'The instruments could not load.' : 'The instruments need a secure address: https, or localhost.'}{' '}
          {simple
            ? 'I can still hum the tune with simple sounds.'
            : secure && 'Check your connection and try again.'}
        </Guide>
        <div className="flex flex-wrap gap-3">
          {simple && <Button variant="primary" onClick={() => setBand('synth')}>Use simple sounds</Button>}
          <Button variant={simple ? 'secondary' : 'primary'} onClick={() => setBand('loading')}>Try again</Button>
        </div>
      </div>
    ),
  }
}
