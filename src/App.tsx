import { CreatorBadges } from './screens/CreatorBadges'
import { Badges } from './screens/Badges'
import { Outfit } from './components/Accessories'
import { UnlockNotice, Wardrobe } from './screens/Wardrobe'
import { useSave } from './state/store'
import { Collections } from './screens/Collections'
import { Community } from './screens/Community'
import { useState } from 'react'
import { engine } from './audio/engine'
import { useEngineStatus } from './audio/usePlayer'
import { CalibrationModal } from './components/CalibrationModal'
import { SettingsBar } from './components/SettingsBar'
import { Button, Tape } from './components/ui'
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
        {(skill || publicPlay || route === 'daily' || route === 'comebacks' || route.startsWith('a/') || route.startsWith('path/')) &&
          <UnlockNotice key={route} />}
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
