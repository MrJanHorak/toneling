import { useState } from 'react'
import { engine } from './audio/engine'
import { useEngineStatus } from './audio/usePlayer'
import { CalibrationModal } from './components/CalibrationModal'
import { SettingsBar } from './components/SettingsBar'
import { Button } from './components/ui'
import { Assigned } from './screens/Assigned'
import { Account, AccountBarrier, AccountStatus } from './screens/Account'
import { Comebacks } from './screens/Comebacks'
import { Credits } from './screens/Credits'
import { Daily } from './screens/Daily'
import { Home } from './screens/Home'
import { LearningPath } from './screens/LearningPath'
import { PowerOn } from './screens/PowerOn'
import { Practice } from './screens/Practice'
import { Teach } from './screens/Teach'
import { SKILL_IDS } from './screens/skills'
import { useRoute } from './useRoute'

export function App() {
  return <AccountBarrier><Game /></AccountBarrier>
}

function Game() {
  const status = useEngineStatus()
  const route = useRoute()
  const [calibrating, setCalibrating] = useState(false)

  const skill = SKILL_IDS.find((id) => id === route)

  if (status !== 'ready' && status !== 'interrupted' && route !== 'account' && route !== 'teach') return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pt-4 sm:px-6">
      <AccountStatus />
      <PowerOn status={status} />
    </div>
  )

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pt-4 pb-10 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <a href="#/" className="self-start font-tape text-3xl leading-none sm:pb-2">
          {route ? '← Toneling' : 'Toneling'}
        </a>
        <AccountStatus />
        {(status === 'ready' || status === 'interrupted') && <SettingsBar
          onCalibrate={() => {
            engine.stop()
            setCalibrating(true)
          }}
        />}
      </header>
      {status === 'interrupted' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-raised p-3 pl-4">
          <p>Your device paused the sound.</p>
          <Button variant="primary" onClick={() => void engine.unlock()}>Resume sound</Button>
        </div>
      )}
      {route === 'daily' ? <Daily />
        : route === 'account' ? <Account />
        : route === 'path' || route.startsWith('path/') ? <LearningPath lessonId={route.startsWith('path/') ? route.slice(5) : undefined} />
        : route === 'credits' ? <Credits />
        : route === 'comebacks' ? <Comebacks />
        : route === 'teach' ? <Teach />
        : route.startsWith('a/') ? <Assigned key={route} code={route.slice(2)} />
        : skill ? <Practice key={skill} skill={skill} />
        : <Home />}
      {!route && (
        <footer className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
          <a href="#/teach" className="underline decoration-line underline-offset-4 hover:decoration-cream">
            For teachers: make an assignment
          </a>
          <a href="#/credits" className="underline decoration-line underline-offset-4 hover:decoration-cream">
            Music and software credits
          </a>
        </footer>
      )}
      {calibrating && <CalibrationModal onClose={() => setCalibrating(false)} />}
    </div>
  )
}
