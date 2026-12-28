import { ShareText } from '../components/ShareText'
import { appLink } from '../components/ShareCard'
import { type Listing, creatorPage, original, listings, report, type ListingPage } from '../account/community'
import { Review } from './Review'
import { useAccount } from '../account/account'
import { Button } from '../components/ui'
import { useEffect, useState } from 'react'
import { decodeAssignment, roundCount } from '../game/assignment'
import { bonus, recommended, requiresMic, starters, weeklyTheme } from '../game/community'
import { localDay } from '../game/daily'
import { useSave } from '../state/store'
import { sum } from '../state/save'
import { Favorite } from '../components/Favorite'
import { formatPoints, Tape } from '../components/ui'
import { SKILLS, SKILL_IDS } from './skills'

const field = 'min-h-11 rounded-lg bg-raised px-3 text-cream'
const link = 'inline-flex min-h-11 items-center rounded-lg bg-key px-4 font-semibold text-ink'

export function Community({ creator = '', source = '' }: { creator?: string; source?: string }) {
  const scoped = !!creator || !!source
  const save = useSave()
  const { assignments, favorites } = save
  const [view, setView] = useState('Explore')
  const [skill, setSkill] = useState('')
  const [query, setQuery] = useState('')
  const [noMic, setNoMic] = useState(false)
  const uid = useAccount().user?.uid
  const day = localDay()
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
    const request = creator ? creatorPage(creator) : source
      ? original(source).then(item => ({ rows: item ? [item] : [] })) : listings(day)
    void request.then(result => { if (active) setPage(result) }).catch(() => {
      if (active) {
        setPage({ rows: [] })
        setMessage(scoped ? 'This page could not be loaded.' : 'Community listings are unavailable. Studio sets are still playable.')
      }
    }).finally(() => { if (active) { setLoading(false); setReady(true) } })
    return () => { active = false }
  }, [revision, day, creator, source, scoped])
  const items = page.pick ? [page.pick, ...page.rows.filter(row => row.id !== page.pick?.id)] : page.rows
  const today = page.pick?.code ?? bonus(day)
  async function loadMore() {
    if (!page.cursor || loading) return
    setLoading(true)
    setMoreError(false)
    try {
      const next = creator ? await creatorPage(creator, page.cursor) : await listings(day, page.cursor)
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
  type Card = { code: string; listing?: Listing }
  const explore: Card[] = items.map(listing => ({ listing, code: listing.code }))
  if (!scoped) {
    if (ready && !page.pick) explore.unshift({ code: today })
    explore.push(...starters.map(code => ({ code })))
  }
  const suggested = explore.filter(card => recommended(card.code, save))
  function savedCard(code: string): Card {
    const matches = items.filter(row => row.code === code)
    return { code, listing: matches.length === 1 ? matches[0] : undefined }
  }
  const entries = view === 'Favorites' ? favorites.map(savedCard) : view === 'Recent' ? assignments.map(a => savedCard(a.code))
    : view === 'For you' ? suggested : explore
  const cards = entries.flatMap(({ code, listing }) => {
    const item = decodeAssignment(code)
    if (!item || (noMic && requiresMic(code))) return []
    const skills = [...new Set(item.parts.map(p => p.skill))]
    if (skill && !skills.some(s => s === skill)) return []
    const title = item.title || 'Untitled challenge'
    if (!title.toLowerCase().includes(query.trim().toLowerCase())) return []
    const record = assignments.find(a => a.code === code)
    const count = roundCount(item.parts)
    const played = record?.replay ?? record?.totals ?? []
    return [<article key={listing?.id ?? code} className="flex min-w-0 flex-col gap-3 rounded-2xl bg-panel p-5">
      <p className="text-sm text-muted">{!scoped && code === today && listing?.id === page.pick?.id ? 'Daily bonus · outside your streak' : !listing && starters.includes(code) ? 'Toneling studio' : 'Shared challenge'}</p>
      <h2 className="text-xl font-bold wrap-break-word">{title}</h2>
      {listing?.handle && <a className="w-fit underline wrap-break-word" href={'#/creator/' + listing.handle}>@{listing.handle}</a>}
      {listing?.source && <a className="w-fit text-sm underline" href={'#/original/' + listing.source}>Remixed from another challenge ↗</a>}
      <p>{skills.map(s => SKILLS[s].name).join(' · ')}</p>
      <p className="text-sm text-muted">{count} {count === 1 ? 'round' : 'rounds'} · ~{count} min{requiresMic(code) && ' · Microphone required'}</p>
      {record && record.totals.length === count && <p>Best {formatPoints(record.best ?? sum(record.totals))} / {formatPoints(count * 5000)}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <a className={link} href={'#/a/' + code}>{played.length === count ? 'Results & replay' : played.length ? 'Continue' : 'Play'}</a>
        <Favorite code={code} />
        {listing?.remix && <a className="inline-flex min-h-11 items-center underline" href={'#/remix/' + listing.id}>Remix</a>}
        {listing && (uid ? <Button variant="quiet" onClick={() => void flag(listing.id)}>Report</Button>
          : <a href="#/account" className="underline">Sign in to report</a>)}
      </div>
    </article>]
  })
  return <main className="flex flex-col gap-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Tape as="h1" className="max-w-full text-3xl wrap-break-word">{creator ? '@' + creator : source ? 'Original challenge' : 'Community challenges'}</Tape>
      <a href="#/challenge" className="underline">Create a challenge</a>
    </div>
    {scoped && <div className="flex flex-wrap items-center gap-3">
      <a href="#/community" className="underline">Back to Community</a>
      {creator && <p>Public challenges by this creator</p>}
      {creator && items.length > 0 && <ShareText label="Share creator page" text={appLink() + '#/creator/' + creator} />}
    </div>}
    {!scoped && <><details className="rounded-xl bg-panel px-4 py-2">
      <summary className="cursor-pointer py-2 font-semibold">How Community works</summary>
      <div className="mb-2 flex max-w-prose flex-col gap-3">
        <p>Play as a guest. The daily bonus is extra practice and never changes your five-round Daily Practice score or streak.</p>
        <p>Keep up to 40 links in Favorites. Recent tracks your last 60 challenges, including unfinished ones. When a challenge drops out of Recent, its scores go with it. Guest progress stays in this browser.</p>
        <p>For you appears when a loaded set matches a skill in Comebacks. Search and filters cover loaded sets. Choose Load more challenges to check older listings.</p>
        <p>Choose a creator’s alias to see their public sets. Remix appears when they allow copies in the editor. Sign in before editing if you want to save your copy. Direct links carry the playable challenge. Public listings also link back to the original.</p>
        <p>To publish, sign in before creating, save your challenge, then choose Share with Community. A reviewer checks it before it appears. Use Refresh sharing status in Saved challenges to check the decision. You can withdraw it later. Anyone who already has the link can still play.</p>
      </div>
    </details>
    <div className="flex flex-wrap gap-2">
      {['Explore', 'Favorites', 'Recent', ...(suggested.length || view === 'For you' ? ['For you'] : [])].map(v => <button key={v} aria-pressed={view === v}
        className={view === v ? link : field} onClick={() => setView(v)}>{v}</button>)}
    </div>
    </>}
    {!source && <div className="flex flex-wrap items-center gap-3">
      <input type="search" className={field + ' min-w-0 flex-auto'} aria-label="Search titles" placeholder="Search titles" value={query} onChange={e => setQuery(e.target.value)} />
      <select className={field} aria-label="Skill" value={skill} onChange={e => setSkill(e.target.value)}>
        <option value="">All skills</option>
        {SKILL_IDS.map(s => <option key={s} value={s}>{SKILLS[s].name}</option>)}
      </select>
      <label><input type="checkbox" checked={noMic} onChange={e => setNoMic(e.target.checked)} /> No mic needed</label>
    </div>}
    {!scoped && view === 'Explore' && <p className="text-cream/90"><strong>This week’s creator prompt</strong> · {weeklyTheme(day)} <a className="underline" href="#/challenge">Create yours</a></p>}
    {view === 'For you' && <p>These sets practice skills in your Comebacks.</p>}
    {message && <p role="status">{message}</p>}
    {!scoped && uid && <Review key={uid} uid={uid} refresh={() => refresh(r => r + 1)} />}
    {!ready && view === 'Explore' && <p role="status">{scoped ? 'Loading challenges…' : 'Daily bonus is loading…'}</p>}
    {ready && loading && <p role="status">Loading community challenges…</p>}
    {cards.length ? <div className="grid gap-4 sm:grid-cols-2">{cards}</div> :
      ready && !message && <p role="status">{source ? 'This original is no longer available.' : creator && !items.length ? 'No public challenges for this alias.' : query || skill || noMic ? 'No matches in the loaded challenges. Try changing the filters.'
        : view === 'Favorites' ? 'Choose Add to favorites on a challenge to keep its link here.'
        : view === 'Recent' ? 'Finish a round to see the challenge here.' : 'No matching practice sets yet.'}</p>}
    {page.cursor && (view === 'Explore' || view === 'For you') && <>
      {moreError && <p role="alert">Could not load more challenges. Try again.</p>}
      <Button disabled={loading} onClick={() => void loadMore()}>Load more challenges</Button>
    </>}
  </main>
}
