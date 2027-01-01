import { ModeGuide } from './ModeGuide'
import { ChallengeArt } from '../components/ChallengeArt'
import { original, type Listing } from '../account/community'
import { useEffect, useRef, useState } from 'react'
import { useAccount } from '../account/account'
import { ShareText } from '../components/ShareText'
import { appLink, isPublic } from '../components/ShareCard'
import { Button, Tape, accent } from '../components/ui'
import { MAX_ASSIGNED, MAX_TITLE, namedChallenge, decodeAssignment, encodeAssignment, roundCount } from '../game/assignment'
import type { Assignment, AssignmentPart } from '../game/assignment'
import { LEVEL_CHOICES } from '../game/levels'
import { validCustom, type CustomMusic } from '../game/customMusic'
import type { Skill } from '../game/prompts'
import { field } from '../components/ui'
import { ChallengeLibrary } from './ChallengeLibrary'
import { CustomMusicEditor, starterMusic } from './CustomMusicEditor'
import { SKILLS, SKILL_IDS } from './skills'

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]!.toString(36)
const linkFor = (code: string) => `${appLink()}#/a/${code}`
/** A rule of thumb: about a minute per round. */
const MINUTES = 1

export function Teach({ remix = '' }: { remix?: string }) {
  const account = useAccount()
  const [listing, setListing] = useState<Listing | null>()
  useEffect(() => {
    if (!remix) return
    let active = true
    void original(remix).then(row => { if (active) setListing(row) })
      .catch(() => { if (active) setListing(null) })
    return () => { active = false }
  }, [remix])
  if (remix && listing === undefined) return <main role="status">Opening the original challenge…</main>
  const initial = listing?.remix ? decodeAssignment(listing.code) : null
  if (remix && !initial) return <main>This challenge is unavailable or no longer allows remixes. <a className="underline" href="#/community">Back to Community</a></main>
  return <AssignmentBuilder initial={initial} remix={remix} key={account.user?.uid} uid={account.user?.uid} accountsEnabled={account.phase !== 'disabled'} />
}

function AssignmentBuilder({ uid, accountsEnabled, remix, initial }: {
  uid?: string; accountsEnabled: boolean; remix: string; initial: Assignment | null
}) {
  const [source, setSource] = useState(remix)
  const titleInput = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(initial ? ('Remix of ' + (initial.title || 'Untitled challenge')).slice(0, MAX_TITLE).replace(/[\uD800-\uDFFF]/gu, '') : '')
  const [seed, setSeed] = useState(() => initial?.seed ?? newSeed())
  const [parts, setParts] = useState<(AssignmentPart & { id: number })[]>(() => initial?.parts.map((part, id) => ({ ...part, id })) ?? [
    { id: 0, skill: 'sequence', level: '1', count: 3 },
    { id: 1, skill: 'rhythm', level: '1simple', count: 2 },
  ])
  const total = roundCount(parts)
  const code = encodeAssignment({ seed, title, parts })
  const named = namedChallenge(title)
  const valid = parts.every((part) => !part.custom || validCustom(part.custom)) && code.length <= 1100
  const link = linkFor(code)

  const change = (id: number, patch: Partial<AssignmentPart>) =>
    setParts(parts.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  function changeMusic(id: number, music: CustomMusic) {
    if (music.kind === 'odd-rhythm' && music.changedMask === music.beats[music.changedBeat]) {
      music = { ...music, changedMask: music.changedMask ^ 1 }
    }
    if (music.kind === 'odd-melody') {
      const changedNote = Math.min(music.changedNote, music.notes.length - 1)
      music = { ...music, changedNote, changedStep: music.changedStep === music.notes[changedNote] ? music.changedStep % 8 + 1 : music.changedStep }
    }
    change(id, { custom: music })
  }

  function loadCopy(assignment: Assignment, origin = '') {
    setSource(origin)
    setTitle(namedChallenge(assignment.title) ? assignment.title : '')
    setSeed(assignment.seed)
    setParts(assignment.parts.map((part, id) => ({ ...part, id })))
    titleInput.current?.focus()
  }

  return (
    <main className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <ChallengeArt kind="studio" className="w-1/4 max-w-28 shrink-0" />
        <Tape as="h1" className="text-3xl">{source ? 'Remix a challenge' : 'Create a challenge'}</Tape>
      </div>
      {source && <p className="rounded-xl bg-panel p-4">You’re editing a separate copy. Change a round or write a new variation. A published remix will link to the <a className="underline" target="_blank" rel="noopener" href={'#/original/' + source}>original challenge</a>. The original must still allow remixes when you save, submit and publish.</p>}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="max-w-prose text-pretty">Give your challenge a title, choose your rounds, then try it yourself.</p>
        <ModeGuide />
      </div>
      {!uid && accountsEnabled && <p className="max-w-prose rounded-xl border-l-4 border-sequence bg-panel p-3 text-sm">
        Build and preview a challenge below. <a href="#/account" className="font-bold text-sequence underline">Sign in</a> to save, share a link, or submit it for Community review.</p>}

      <label className="flex max-w-xl flex-col gap-1 text-sm text-muted">
        Title (required to save or share)
        <input
          ref={titleInput} required className={field} value={title} maxLength={MAX_TITLE} placeholder="Melody and rhythm mix"
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>

      <ul className="flex flex-col gap-3">
        {parts.map((p, i) => (
          <li
            key={p.id}
            style={accent(p.skill)}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 rounded-2xl border-l-8 border-(--accent) bg-panel p-4 sm:grid-cols-[1.2fr_1.2fr_auto_auto]"
          >
            <label className="col-span-2 flex min-w-0 flex-col gap-1 text-sm text-muted sm:col-span-1">
              Mode
              <select
                className={field}
                value={p.custom ? `custom-${p.custom.kind}` : p.skill}
                onChange={(e) => {
                  const kind = e.target.value.replace(/^custom-/, '')
                  if (e.target.value.startsWith('custom-')) {
                    const custom = structuredClone(starterMusic[kind as CustomMusic['kind']])
                    change(p.id, { custom, skill: kind === 'rhythm' || kind === 'tempo' ? 'rhythm' : kind === 'melody' || kind === 'sing' || kind === 'five' ? 'sequence' : kind === 'tuner' ? 'tuner' : 'odd', level: 'custom', count: 1 })
                  } else {
                    const skill = kind as Skill
                    change(p.id, { custom: undefined, skill, level: LEVEL_CHOICES[skill][0]!.code })
                  }
                }}
              >
                <optgroup label="Generated practice">
                  {SKILL_IDS.map((id) => <option key={id} value={id}>{SKILLS[id].name}</option>)}
                </optgroup>
                <optgroup label="Write your own music">
                  <option value="custom-five">Pitch Five · Write five notes</option>
                  <option value="custom-melody">Write a melody</option>
                  <option value="custom-rhythm">Write a rhythm</option>
                  <option value="custom-odd-melody">Melody odd-one-out</option>
                  <option value="custom-odd-rhythm">Rhythm odd-one-out</option>
                  <option value="custom-tempo">Guess my rhythm’s tempo</option>
                  <option value="custom-tuner">Tune my shifted melody</option>
                  <option value="custom-sing">Sing my melody back</option>
                </optgroup>
              </select>
            </label>
            {!p.custom && <label className="col-span-2 flex min-w-0 flex-col gap-1 text-sm text-muted sm:col-span-1">
              Level
              <select className={field} value={p.level} onChange={(e) => change(p.id, { level: e.target.value })}>
                {LEVEL_CHOICES[p.skill].map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
            </label>}
            {p.custom && <CustomMusicEditor value={p.custom} onChange={(music) => changeMusic(p.id, music)} />}
            {!p.custom && <div role="group" aria-label={`Rounds in part ${i + 1}`} className="flex items-center gap-1 sm:gap-2">
              <Button className="px-3 sm:px-4" aria-label="One round less" disabled={p.count <= 1} onClick={() => change(p.id, { count: p.count - 1 })}>−</Button>
              <span className="min-w-16 text-center text-sm font-semibold sm:min-w-20 sm:text-base">{p.count} {p.count === 1 ? 'round' : 'rounds'}</span>
              <Button className="px-3 sm:px-4" aria-label="One round more" disabled={total >= MAX_ASSIGNED} onClick={() => change(p.id, { count: p.count + 1 })}>+</Button>
            </div>}
            <Button className="justify-self-end px-2 sm:ml-2 sm:px-4" variant="quiet" disabled={parts.length === 1} aria-label={`Remove part ${i + 1}`} onClick={() => setParts(parts.filter((q) => q.id !== p.id))}>
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button
          disabled={total >= MAX_ASSIGNED}
          onClick={() => setParts([...parts, { id: Math.max(...parts.map((p) => p.id)) + 1, skill: 'key', level: '1', count: 1 }])}
        >
          Add a part
        </Button>
        <Button variant="quiet" onClick={() => setSeed(newSeed())}>Draw other questions</Button>
        <p className="text-sm text-muted">
          {total} {total === 1 ? 'round' : 'rounds'}, about {total * MINUTES} {total * MINUTES === 1 ? 'minute' : 'minutes'}
          {total >= MAX_ASSIGNED && `. ${MAX_ASSIGNED} is the most one link can hold`}
        </p>
      </div>

      <section aria-label="Link" className="flex flex-col gap-4 rounded-2xl bg-panel p-5">
        {!valid && <p role="alert" className="text-off">{code.length > 1100 ? 'This challenge is too long for one link. Remove a part or split it into two challenges.' : 'Check the notes, beats and tempo (60–160 BPM).'}</p>}
        {!named && <button type="button" className="min-h-11 text-left font-semibold text-key underline" onClick={() => titleInput.current?.focus()}>Add a title to save or share this challenge</button>}
        {valid && named && (uid || !accountsEnabled) && <output className="rounded-lg bg-desk p-3 text-sm break-all">{link}</output>}
        <div className="flex flex-wrap items-start gap-3">
          {valid && named && <>
            {uid || !accountsEnabled ? (
              <div><ShareText label="Copy the link" text={link} /></div>
            ) : (
              <a
                href="#/account"
                className="inline-flex min-h-11 items-center rounded-lg bg-key px-4 font-semibold text-ink hover:brightness-110"
              >
                Sign in to share link
              </a>
            )}
            <a
              href={link} target="_blank" rel="noopener"
              className="inline-flex min-h-11 items-center rounded-lg px-4 font-semibold underline decoration-line underline-offset-4 hover:decoration-cream"
            >
              Try it yourself
            </a>
          </>}
        </div>
        {!isPublic() && (
          <p className="text-sm text-pretty text-close">
            You’re running Toneling on your own computer or network, so this link only works there.
          </p>
        )}
        <p className="max-w-prose text-sm text-pretty text-muted">
          Direct links leave out your username and stay off the Community page. Anyone who receives it can pass it on. Players can share their first result as a message.
        </p>
      </section>
      {uid && <ChallengeLibrary source={source} uid={uid} code={valid && named ? code : ''} linkFor={linkFor} onLoad={loadCopy} />}
    </main>
  )
}
