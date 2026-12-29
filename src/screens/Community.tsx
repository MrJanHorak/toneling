import { ReactToChallenge } from '../components/Reactions'
import { WeeklyChallenge } from './Badges'
import { ChallengeArt, RoundStrip } from '../components/ChallengeArt'
import { Collect } from './Collections'
import { MAX_FOLLOWING } from '../state/discovery'
import { ShareText } from '../components/ShareText'
import { appLink } from '../components/ShareCard'
import { type Listing, followingPage, creatorPage, original, listings, report, type ListingPage } from '../account/community'
import { Review } from './Review'
import { useAccount } from '../account/account'
import { Button } from '../components/ui'
import { useEffect, useState } from 'react'
import { decodeAssignment, roundCount } from '../game/assignment'
import { bonus, suggestions, requiresMic, starters } from '../game/community'
import { useLocalDay } from '../useLocalDay'
import { updateSave, useSave } from '../state/store'
import { sum } from '../state/save'
import { Favorite } from '../components/Favorite'
import { accent, formatPoints, Tape } from '../components/ui'
import { SKILLS, SKILL_IDS } from './skills'

const field = 'min-h-11 rounded-lg bg-raised px-3 text-cream'
const link = 'inline-flex min-h-11 items-center rounded-lg bg-key px-4 font-semibold text-ink'

function Follow({ handle }: { handle: string }) {
  const { following } = useSave()
  const active = following.includes(handle)
  const full = !active && following.length >= MAX_FOLLOWING
  return <Button variant="quiet" disabled={full} onClick={() => updateSave(data => ({
    ...data, following: active ? data.following.filter(h => h !== handle) : [...data.following, handle],
  }))}>{active ? 'Unfollow' : full ? 'Following limit reached' : 'Follow'}</Button>
}

type Props = { creator?: string; source?: string; following?: boolean }
export function Community(props: Props) {
  const { following } = useSave()
  return <Gallery key={props.following ? following.join(',') : 'gallery'} {...props} />
}

function Gallery({ creator = '', source = '', following = false }: Props) {
  const scoped = !!creator || !!source
  const save = useSave()
  const { assignments, favorites } = save
  const [view, setView] = useState(following ? 'Following' : 'Explore')
  const [unplayed, setUnplayed] = useState(false)
  const aliases = following ? save.following : undefined
  const [skill, setSkill] = useState('')
  const [query, setQuery] = useState('')
  const [noMic, setNoMic] = useState(false)
  const uid = useAccount().user?.uid
  const day = useLocalDay()
  const [page, setPage] = useState<ListingPage>({ rows: [] })
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [moreError, setMoreError] = useState(false)
  const [message, setMessage] = useState('')
  const [revision, refresh] = useState(0)
  useEffect(() => {
    let active = true
    setLoading(true)
    setReady(false)
    setMoreError(false)
    setMessage('')
    const request = aliases ? followingPage(aliases) : creator ? creatorPage(creator) : source
      ? original(source).then(item => ({ rows: item ? [item] : [] })) : listings(day)
    void request.then(result => { if (active) setPage(result) }).catch(() => {
      if (active) {
        setPage({ rows: [] })
        setMessage(scoped || aliases ? 'This page could not be loaded.' : 'Community listings are unavailable. Studio sets are still playable.')
      }
    }).finally(() => { if (active) { setLoading(false); setReady(true) } })
    return () => { active = false }
  }, [revision, day, creator, source, scoped, aliases])
  const items = page.pick ? [page.pick, ...page.rows.filter(row => row.id !== page.pick?.id)] : page.rows
  const today = page.pick?.code ?? bonus(day)
  async function loadMore() {
    if (!page.cursor || loading) return
    setLoading(true)
    setMoreError(false)
    try {
      const next = aliases ? await followingPage(aliases, page.cursor) : creator ? await creatorPage(creator, page.cursor) : await listings(day, page.cursor)
      setPage(current => current === page ? { ...current, rows: [...current.rows, ...next.rows], cursor: next.cursor } : current)
    } catch { setMoreError(true) }
    finally { setLoading(false) }
  }
  async function flag(id: string) {
    if (!uid || !window.confirm('Send this challenge to the moderators for review?')) return
    try { await report(id); setMessage('Thanks for flagging this challenge.') }
    catch { setMessage('Report already sent or unavailable.') }
  }
  // Separate listing identities even when two people publish the same playable code.
  type Card = { code: string; listing?: Listing; reason?: string }
  const explore: Card[] = items.map(listing => ({ listing, code: listing.code }))
  if (!scoped && !following) {
    if (ready && !page.pick) explore.unshift({ code: today })
    explore.push(...starters.map(code => ({ code })))
  }
  function savedCard(code: string): Card {
    const matches = items.filter(row => row.code === code)
    return { code, listing: matches.length === 1 ? matches[0] : undefined }
  }
  const entries: Card[] = view === 'Favorites' ? favorites.map(savedCard) : view === 'Recent' ? assignments.map(a => savedCard(a.code))
    : view === 'For you' ? suggestions(explore, save, day) : explore
  const cards = entries.flatMap(({ code, listing, reason }) => {
    const item = decodeAssignment(code)
    if (!item || (noMic && requiresMic(code))) return []
    const skills = [...new Set(item.parts.map(p => p.skill))]
    if (skill && !skills.some(s => s === skill)) return []
    const title = item.title || 'Untitled challenge'
    if (!title.toLowerCase().includes(query.trim().toLowerCase())) return []
    const record = assignments.find(a => a.code === code)
    if (view !== 'Recent' && unplayed && record) return []
    const count = roundCount(item.parts)
    const played = record?.replay ?? record?.totals ?? []
    const daily = !scoped && code === today && listing?.id === page.pick?.id
    const primary = skills[0]!
    const complete = record?.totals.length === count
    return [<article key={listing?.id ?? code} style={accent(primary)}
      className={'flex min-w-0 flex-col gap-3 rounded-2xl bg-panel p-4 sm:p-5 ' + (daily ? 'ring-2 ring-key' : 'ring-1 ring-line')}>
      <div className="flex items-center gap-2">
        <div className="min-w-0 grow">
          <p className={daily ? 'font-semibold text-key' : 'text-sm font-semibold text-(--accent)'}>
            {daily ? '★ Daily bonus' : !listing && starters.includes(code) ? 'Toneling studio' : 'Shared challenge'}
          </p>
          {daily && <p className="text-sm text-muted">Outside your streak</p>}
          <h2 className="mt-1 text-xl leading-tight font-bold wrap-anywhere">{title}</h2>
        </div>
        <ChallengeArt kind={primary} className="w-1/3 max-w-30 shrink-0" />
      </div>
      <RoundStrip count={count} played={played.length} complete={complete} replay={!!record?.replay} />
      {reason && <p className="text-sm">{reason}</p>}
      {listing?.handle && <a className="w-fit underline wrap-break-word" href={'#/creator/' + listing.handle}>@{listing.handle}</a>}
      {listing?.source && <a className="w-fit text-sm underline" href={'#/original/' + listing.source}>Remixed from another challenge ↗</a>}
      <p>{skills.map(s => SKILLS[s].name).join(' · ')}</p>
      <p className="text-sm text-muted">{count} {count === 1 ? 'round' : 'rounds'} · ~{count} min{requiresMic(code) && ' · Microphone required'}</p>
      {record && complete && <p>Best {formatPoints(record.best ?? sum(record.totals))} / {formatPoints(count * 5000)}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <a className="inline-flex min-h-11 items-center rounded-lg bg-(--accent) px-4 font-bold text-ink hover:brightness-110" href={listing ? '#/play/' + listing.id + '/' + code : '#/a/' + code}>{played.length === count ? 'Results & replay' : played.length ? 'Continue' : record?.replay ? 'Play again' : 'Play'}</a>
        <Favorite code={code} />
        {listing?.remix && <a className="inline-flex min-h-11 items-center underline" href={'#/remix/' + listing.id}>Remix</a>}
        {listing && uid && <Button variant="quiet" onClick={() => void flag(listing.id)}>Report</Button>}
        {listing && !uid && <a href="#/account" className="underline">Sign in to react or report</a>}
      </div>
      {listing && uid && <ReactToChallenge target={listing} />}
      <Collect code={code} />
    </article>]
  })
  return <main className="flex flex-col gap-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Tape as="h1" className="max-w-full text-3xl wrap-break-word">{creator ? '@' + creator : source ? 'Original challenge' : 'Community challenges'}</Tape>
      {(scoped || view !== 'Explore') && <a href="#/challenge" className="underline">Create a challenge</a>}
    </div>
    {!scoped && view === 'Explore' && <WeeklyChallenge />}
    {scoped && <div className="flex flex-wrap items-center gap-3">
      <a href="#/community" className="underline">Back to Community</a>
      {creator && <p>Public challenges by this creator</p>}
      {creator && (items.length > 0 || save.following.includes(creator)) && <Follow handle={creator} />}
      {creator && items.length > 0 && <ShareText label="Share creator page" text={appLink() + '#/creator/' + creator} />}
    </div>}
    {!scoped && <><details className="rounded-xl bg-panel px-4 py-2">
      <summary className="cursor-pointer py-2 font-semibold">How Community works</summary>
      <div className="mb-2 flex max-w-prose flex-col gap-3">
        <p>Play as a guest. The daily bonus is extra practice and never changes your five-round Daily Practice score or streak.</p>
        <p>Weekly challenges run Monday through Sunday on your device. Finish the three rounds to earn a pin. Your Daily Practice streak stays separate. You can still play an older link for practice.</p>
        <p>Each segment marks one round. Finish a challenge to earn its Complete stamp. A replay starts a fresh row of segments and keeps your stamp while the result is in Recent.</p>
        <p>Keep up to 40 links in Favorites. Recent tracks your last 60 challenges, including unfinished ones. When a challenge drops out of Recent, its scores go with it. Guest progress stays in this browser.</p>
        <p>Follow up to 20 creators from their public pages. Only you can see your list. Search and filters cover loaded sets. Choose Load more challenges to check older listings.</p>
        <p>Use Add to collection to group challenges in your own order. Open Collections to play the next unfinished set or share a copy. Anyone with the link can play all its sets, even private ones.</p>
        <p>Choose a creator’s alias to see their public sets. Remix appears when they allow copies in the editor. Sign in before editing if you want to save your copy. Direct links carry the playable challenge. Public listings also link back to the original.</p>
        <p>Sign in and choose React to this challenge on a published card or its results page. Choose one reaction, then change or remove it whenever you like. Creators see counts without names under Creator badges.</p>
        <p>Once a reviewer approves your work, open <a className="underline" href="#/creator-badges">Creator badges</a> to see which badges you’ve earned. Anonymous challenges count too.</p>
        <p>To publish, sign in before creating, save your challenge, then choose Share with Community. A reviewer checks it before it appears. Use Refresh sharing status in Saved challenges to check the decision. You can withdraw it later. Anyone who already has the link can still play.</p>
      </div>
    </details>
    <div className="flex flex-wrap gap-2">
      {(following ? ['Explore'] : ['Explore', 'For you', 'Favorites', 'Recent']).map(v => <button key={v} aria-pressed={view === v}
        className={view === v ? link : field} onClick={() => { if (following) location.hash = '#/community'; else setView(v) }}>{v}</button>)}
      <a href="#/following" className={following ? link : field + ' inline-flex items-center'}>Following</a>
      <a href="#/collections" className={field + ' inline-flex items-center'}>Collections</a>
    </div>
    </>}
    {aliases && <div className="flex flex-wrap items-center gap-3">
      {aliases.map(handle => <span key={handle}><a className="underline" href={'#/creator/' + handle}>@{handle}</a> <Follow handle={handle} /></span>)}
    </div>}
    {!source && <div className="flex flex-wrap items-center gap-3">
      <input type="search" className={field + ' min-w-0 flex-auto'} aria-label="Search titles" placeholder="Search titles" value={query} onChange={e => setQuery(e.target.value)} />
      <select className={field} aria-label="Skill" value={skill} onChange={e => setSkill(e.target.value)}>
        <option value="">All skills</option>
        {SKILL_IDS.map(s => <option key={s} value={s}>{SKILLS[s].name}</option>)}
      </select>
      <label><input type="checkbox" checked={noMic} onChange={e => setNoMic(e.target.checked)} /> No mic needed</label>
      {view !== 'Recent' && <label><input type="checkbox" checked={unplayed} onChange={e => setUnplayed(e.target.checked)} /> Unplayed</label>}
    </div>}

    {view === 'For you' && <p>Unfinished challenges come first. Then try Comebacks, creators you follow and skills from your favorites.</p>}
    {message && <p role="status">{message}</p>}
    {!scoped && uid && <Review key={uid} uid={uid} refresh={() => refresh(r => r + 1)} />}
    {!ready && (following || view === 'Explore') && <p role="status">{scoped || following ? 'Loading challenges…' : 'Daily bonus is loading…'}</p>}
    {ready && loading && <p role="status">Loading community challenges…</p>}
    {cards.length ? <div className="grid gap-4 sm:grid-cols-2">{cards}</div> :
      ready && !message && <p role="status">{source ? 'This original is no longer available.' : creator && !items.length ? 'No public challenges for this alias.' : aliases?.length === 0 ? 'Open a creator name in Explore and choose Follow.' : query || skill || noMic || (view !== 'Recent' && unplayed) ? 'No matches in the loaded challenges. Try changing the filters.'
        : view === 'Favorites' ? 'Choose Add to favorites on a challenge to keep its link here.'
        : view === 'Recent' ? 'Finish a round to see the challenge here.' : 'No matching practice sets yet.'}</p>}
    {page.cursor && (following || view === 'Explore' || view === 'For you') && <>
      {moreError && <p role="alert">Could not load more challenges. Try again.</p>}
      <Button disabled={loading} onClick={() => void loadMore()}>Load more challenges</Button>
    </>}
  </main>
}
