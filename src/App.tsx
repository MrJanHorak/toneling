import { Outfit } from './components/Accessories'
import { UnlockNotice, Wardrobe } from './screens/Wardrobe'
import { useSave } from './state/store'
import { Component, lazy, Suspense, useState, type ReactNode } from 'react'
import { engine } from './audio/engine'
import { useEngineStatus } from './audio/usePlayer'
import { CalibrationModal } from './components/CalibrationModal'
import { SettingsBar } from './components/SettingsBar'
import { Button, Tape } from './components/ui'
import { Account, AccountBarrier, AccountStatus } from './screens/Account'
import { Comebacks } from './screens/Comebacks'
import { Daily } from './screens/Daily'
import { Home } from './screens/Home'
import { LearningPath } from './screens/LearningPath'
import { PowerOn } from './screens/PowerOn'
import { Practice } from './screens/Practice'
import { SKILL_IDS } from './screens/skills'
import { useRoute } from './useRoute'

const Assigned = lazy(() => import('./screens/Assigned').then(m => ({ default: m.Assigned })))
const Teach = lazy(() => import('./screens/Teach').then(m => ({ default: m.Teach })))
const Community = lazy(() => import('./screens/Community').then(m => ({ default: m.Community })))
const CreatorBadges = lazy(() => import('./screens/CreatorBadges').then(m => ({ default: m.CreatorBadges })))
const Credits = lazy(() => import('./screens/Credits').then(m => ({ default: m.Credits })))
const Badges = lazy(() => import('./screens/Badges').then(m => ({ default: m.Badges })))
const Collections = lazy(() => import('./screens/Collections').then(m => ({ default: m.Collections })))

// Keep the navigation accessible if an optional screen fails to download.
class ScreenBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <main role="alert" className="flex flex-col gap-4 rounded-2xl bg-panel p-5">
      <h1 className="text-xl font-bold">This screen could not load</h1>
      <p>Check your connection. Reloading may discard unsaved edits.</p>
      <Button onClick={() => window.location.reload()}>Reload Toneling</Button>
    </main>
    return this.props.children
  }
}

export function App() {
  return <AccountBarrier><Game /></AccountBarrier>
}

function Game() {
  const { look } = useSave()
  const status = useEngineStatus()
  const route = useRoute()
  const [calibrating, setCalibrating] = useState(false)

  const skill = SKILL_IDS.find((id) => id === route)
  const publicPlay = /^play\/([a-zA-Z0-9_-]{1,128})\/(.+)$/.exec(route)
  const remix = route.startsWith('remix/') ? route.slice(6) : ''
  const creator = route.startsWith('creator/') ? route.slice(8) : ''
  const original = route.startsWith('original/') ? route.slice(9) : ''
  const collections = route === 'collections' || route.startsWith('collection/')
  const community = collections || route === 'community' || route === 'following' || !!creator || !!original
  const challengeBuilder = route === 'challenge' || route === 'teach' || !!remix
  const soundReady = status === 'ready' || status === 'interrupted'
  const showPowerOn = !soundReady && route !== 'account' && route !== 'creator-badges' && route !== 'badges' && route !== 'wardrobe' && !challengeBuilder && !community

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-5 px-4 pt-4 pb-10 sm:px-6">
      <header className="flex flex-col gap-3 border-b border-line pb-4 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <a href="#/" aria-current={!route ? 'page' : undefined} className="inline-flex min-h-11 items-center hover:brightness-110">
            <Tape className="text-3xl">Toneling</Tape>
          </a>
          <a href="#/community" aria-current={community ? 'page' : undefined} className="inline-flex min-h-11 items-center"><Tape className="text-xl">Community</Tape></a>
          <a href="#/challenge" aria-current={challengeBuilder ? 'page' : undefined} className="inline-flex min-h-11 items-center hover:brightness-110">
            <Tape className="text-xl">Create</Tape>
          </a>
          <AccountStatus current={route === 'account'} />
        </nav>
        {soundReady && <SettingsBar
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
      <Outfit.Provider value={look}>
        <ScreenBoundary key={route}>
          <Suspense fallback={<p role="status">Loading…</p>}>
            {showPowerOn ? <PowerOn status={status} />
              : route === 'creator-badges' ? <CreatorBadges />
              : route === 'badges' ? <Badges />
              : route === 'wardrobe' ? <Wardrobe />
              : route === 'daily' ? <Daily />
              : route === 'account' ? <Account />
              : route === 'path' || route.startsWith('path/') ? <LearningPath lessonId={route.startsWith('path/') ? route.slice(5) : undefined} />
              : route === 'credits' ? <Credits />
              : route === 'comebacks' ? <Comebacks />
              : collections ? <Collections key={route} token={route === 'collections' ? undefined : route.slice(11)} />
              : community ? <Community following={route === 'following'} key={route} creator={creator} source={original} />
              : challengeBuilder ? <Teach key={route} remix={remix} />
              : publicPlay ? <Assigned key={route} listingId={publicPlay[1]} code={publicPlay[2]!} />
              : route.startsWith('a/') ? <Assigned key={route} code={route.slice(2)} />
              : skill ? <Practice key={skill} skill={skill} />
              : <Home />}
          </Suspense>
        </ScreenBoundary>
        {(skill || publicPlay || route === 'daily' || route === 'comebacks' || route.startsWith('a/') || route.startsWith('path/')) &&
          <UnlockNotice key={'unlock:' + route} />}
      </Outfit.Provider>
      {!route && !showPowerOn && (
        <footer className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
          <a href="#/credits" className="underline decoration-line underline-offset-4 hover:decoration-cream">
            Music and software credits
          </a>
        </footer>
      )}
      {calibrating && <CalibrationModal onClose={() => setCalibrating(false)} />}
    </div>
  )
}
