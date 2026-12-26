import { engine } from './audio/engine'
import { useEngineStatus } from './audio/usePlayer'
import { SettingsBar } from './components/SettingsBar'
import { Button } from './components/ui'
import { Home } from './screens/Home'
import { PowerOn } from './screens/PowerOn'
import { useRoute } from './useRoute'

export function App() {
  const status = useEngineStatus()
  const route = useRoute()

  if (status !== 'ready' && status !== 'interrupted') return <PowerOn status={status} />

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pt-4 pb-10 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <a href="#/" className="self-start font-tape text-3xl leading-none sm:pb-2">
          {route ? '← Toneling' : 'Toneling'}
        </a>
        <SettingsBar onCalibrate={() => {}} />
      </header>
      {status === 'interrupted' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-raised p-3 pl-4">
          <p>Your device paused the sound.</p>
          <Button variant="primary" onClick={() => void engine.unlock()}>Resume sound</Button>
        </div>
      )}
      <Home />
    </div>
  )
}
