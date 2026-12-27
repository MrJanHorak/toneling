import { engine } from '../audio/engine'
import type { EngineStatus } from '../audio/engine'
import { Toneling } from '../components/Toneling'
import { Button, Tape } from '../components/ui'

/** Browsers only allow sound after a tap, so the game starts with one. */
export function PowerOn({ status }: { status: EngineStatus }) {
  return (
    <main className="mx-auto flex w-full max-w-md grow flex-col items-center justify-center gap-6 px-4 py-8 text-center sm:px-6">
      <Toneling mood={status === 'loading' ? 'ready' : 'asleep'} className="w-44" />
      <Tape as="h1" className="text-5xl">Toneling</Tape>
      <p className="text-lg text-pretty text-cream/90">
        Train your ear for keys, rhythm, tempo and melody. Five rounds a day, no account needed.
      </p>
      {/* Stays enabled while loading: if iOS ignored the first tap, a second one works. */}
      <Button variant="primary" className="px-8 text-lg" onClick={() => void engine.unlock()}>
        {status === 'loading' ? 'Turning sound on…' : 'Turn sound on'}
      </Button>
      <p role="status" className="min-h-6 text-sm text-muted">
        {status === 'error'
          ? "Sound didn't start. Check your connection and try again."
          : 'Headphones or speakers both work.'}
      </p>
    </main>
  )
}
