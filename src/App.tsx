import { Outfit } from './components/Accessories'
import { AvatarLook, StreakFlair } from './components/Toneling'
import { resolveAvatar } from './state/avatar'
import { UnlockNotice, Wardrobe } from './screens/Wardrobe'
import { useSave } from './state/store'
import { trackRouteView } from './analytics'
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { engine } from './audio/engine'
import { useEngineStatus } from './audio/usePlayer'
import { CalibrationModal } from './components/CalibrationModal'
import { SettingsBar } from './components/SettingsBar'
import { Button, Tape } from './components/ui'
import { Account, AccountBarrier, AccountStatus } from './screens/Account'
import { Home } from './screens/Home'
import { PowerOn } from './screens/PowerOn'
import { SKILL_IDS } from './screens/skills'
import { useRoute } from './useRoute'

const Assigned = lazy(() => import('./screens/Assigned').then(m => ({ default: m.Assigned })))
const Teach = lazy(() => import('./screens/Teach').then(m => ({ default: m.Teach })))
const Community = lazy(() => import('./screens/Community').then(m => ({ default: m.Community })))
const CreatorBadges = lazy(() => import('./screens/CreatorBadges').then(m => ({ default: m.CreatorBadges })))
const Credits = lazy(() => import('./screens/Credits').then(m => ({ default: m.Credits })))
const Badges = lazy(() => import('./screens/Badges').then(m => ({ default: m.Badges })))
const Collections = lazy(() => import('./screens/Collections').then(m => ({ default: m.Collections })))
const Comebacks = lazy(() => import('./screens/Comebacks').then(m => ({ default: m.Comebacks })))
const Daily = lazy(() => import('./screens/Daily').then(m => ({ default: m.Daily })))
const LearningPath = lazy(() => import('./screens/LearningPath').then(m => ({ default: m.LearningPath })))
const Practice = lazy(() => import('./screens/Practice').then(m => ({ default: m.Practice })))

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
  const { look, avatar, streak } = useSave()
  const status = useEngineStatus()
  const route = useRoute()
  const [calibrating, setCalibrating] = useState(false)

  useEffect(() => {
    trackRouteView()
  }, [route])

  const skill = SKILL_IDS.find((id) => id === route)
  const publicPlay = /^play\/([a-zA-Z0-9_-]{1,128})\/(.+)$/.exec(route)
  const remix = route.startsWith('remix/') ? route.slice(6) : ''
  const creator = route.startsWith('creator/') ? route.slice(8) : ''
  const original = route.startsWith('original/') ? route.slice(9) : ''
  const collections = route === 'collections' || route.startsWith('collection/')
  const community = collections || route === 'community' || route === 'following' || !!creator || !!original
  const challengeBuilder = route === 'challenge' || route === 'teach' || !!remix
  const profile = route === 'account' || route === 'badges' || route === 'creator-badges' || route === 'wardrobe'
  const needsAudio = Boolean(
    skill || publicPlay || route === 'daily' || route === 'comebacks' ||
    route.startsWith('a/') || route.startsWith('path/')
  )
  const soundReady = status === 'ready' || status === 'interrupted'
  const showPowerOn = !soundReady && needsAudio

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-5 px-4 pt-4 pb-24 sm:px-6 sm:pb-10">
      <header className="flex items-center justify-between gap-1 border-b border-line pb-3">
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-1 gap-y-1 sm:gap-x-3">
          <a href="#/" aria-current={!route ? 'page' : undefined} className="inline-flex min-h-11 items-center hover:brightness-110">
            <Tape className="text-3xl">Toneling</Tape>
          </a>
          <div className="hidden items-center gap-x-3 sm:flex">
            <a href="#/community" aria-current={community ? 'page' : undefined} className="inline-flex min-h-11 items-center hover:brightness-110">
              <Tape className="text-xl">Community</Tape>
            </a>
            <a href="#/challenge" aria-current={challengeBuilder ? 'page' : undefined} className="inline-flex min-h-11 items-center hover:brightness-110">
              <Tape className="text-xl">Create</Tape>
            </a>
            <AccountStatus current={profile} />
          </div>
        </nav>
        <SettingsBar soundReady={soundReady}
          onCalibrate={() => {
            engine.stop()
            setCalibrating(true)
          }}
        />
      </header>
      {status === 'interrupted' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-raised p-3 pl-4">
          <p>Your device paused the sound.</p>
          <Button variant="primary" onClick={() => void engine.unlock()}>Resume sound</Button>
        </div>
      )}
      <StreakFlair.Provider value={streak.current}>
      <AvatarLook.Provider value={resolveAvatar(avatar)}>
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
        {(skill || publicPlay || route === 'daily' || route === 'comebacks' || route.startsWith('a/') || route.startsWith('path/')) && (
          <Suspense fallback={null}>
            <UnlockNotice key={'unlock:' + route} />
          </Suspense>
        )}
      </Outfit.Provider>
      </AvatarLook.Provider>
      </StreakFlair.Provider>
      {!route && !showPowerOn && (
        <footer className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
          <a href="#/credits" className="underline decoration-line underline-offset-4 hover:decoration-cream">
            Music and software credits
          </a>
        </footer>
      )}
      {calibrating && <CalibrationModal onClose={() => setCalibrating(false)} />}
      <MobileNav route={route} community={community} challengeBuilder={challengeBuilder} profile={profile} />
    </div>
  )
}

function MobileNav({
  route,
  community,
  challengeBuilder,
  profile,
}: {
  route: string
  community: boolean
  challengeBuilder: boolean
  profile: boolean
}) {
  const item = (active: boolean) =>
    `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors ${
      active ? 'text-key' : 'text-muted hover:text-cream'
    }`

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-desk/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <a href="#/" aria-current={!route ? 'page' : undefined} className={item(!route)}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
        <span>Play</span>
      </a>
      <a href="#/community" aria-current={community ? 'page' : undefined} className={item(community)}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
        <span>Community</span>
      </a>
      <a href="#/challenge" aria-current={challengeBuilder ? 'page' : undefined} className={item(challengeBuilder)}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
        <span>Create</span>
      </a>
      <a href="#/account" aria-current={profile ? 'page' : undefined} className={item(profile)}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20a8 8 0 0 1 16 0" />
        </svg>
        <span>Profile</span>
      </a>
    </nav>
  )
}
