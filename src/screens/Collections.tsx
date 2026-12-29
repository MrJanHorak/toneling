import { ChallengeArt } from '../components/ChallengeArt'
import { useState } from 'react'
import { Button, Tape } from '../components/ui'
import { ShareText } from '../components/ShareText'
import { appLink } from '../components/ShareCard'
import { decodeAssignment, roundCount } from '../game/assignment'
import { requiresMic } from '../game/community'
import { availableName, collectionPath, MAX_CODES, MAX_COLLECTIONS, readCollection, type Collection } from '../state/discovery'
import { updateSave, useSave } from '../state/store'
import type { SaveData } from '../state/save'

const field = 'w-full min-w-0 rounded-lg bg-raised px-3 py-2 text-cream'
const row = 'flex flex-wrap items-center gap-2'

function replace(list: Collection, next: Collection) {
  updateSave(data => ({ ...data, collections: data.collections.flatMap(item =>
    item.name !== list.name ? [item] : next.codes.length ? [next] : []) }))
}

function Name({ codes, original, initial = '', label }: {
  codes: string[]; original?: Collection; initial?: string; label: string
}) {
  const { collections } = useSave()
  const [name, setName] = useState(initial)
  if (!original && collections.length >= MAX_COLLECTIONS) return <p>All 12 collection slots are in use.</p>
  const valid = availableName(name, collections.filter(c => c !== original))
  return <div className="flex flex-col gap-2">
    <input className={field} aria-label="Collection name" placeholder="Collection name" maxLength={48}
      value={name} onChange={e => setName(e.target.value)} />
    {name.trim() && !valid && <p>Choose a different name.</p>}
    <Button disabled={!valid || name.trim() === original?.name} onClick={() => {
      const list = { name: name.trim(), codes }
      if (original) replace(original, list)
      else {
        updateSave(data => ({ ...data, collections: [list, ...data.collections] }))
        setName('')
      }
    }}>{label}</Button>
  </div>
}

export function Collect({ code }: { code: string }) {
  const { collections } = useSave()
  const [open, setOpen] = useState(false)
  if (new TextEncoder().encode(JSON.stringify(code)).length > 1102) {
    return <p>This challenge link is too long to collect.</p>
  }
  const count = collections.filter(c => c.codes.includes(code)).length
  return <details className="w-full" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer py-2 underline">{count ? 'In collections (' + count + ')' : 'Add to collection'}</summary>
    {open && <div className="flex flex-col gap-2">
      {collections.map(list => {
        const added = list.codes.includes(code)
        const full = list.codes.length >= MAX_CODES
        return <Button key={list.name} variant="quiet" disabled={added || full}
          onClick={() => replace(list, { ...list, codes: [...list.codes, code] })}>
          <span className="wrap-anywhere">{list.name}{added ? ' (added)' : full ? ' (full)' : ''}</span>
        </Button>
      })}
      <Name codes={[code]} label="Create and add" />
      <a className="underline" href="#/collections">My collections</a>
    </div>}
  </details>
}

function complete(save: SaveData, code: string) {
  return save.assignments.find(a => a.code === code)?.totals.length === roundCount(decodeAssignment(code)!.parts)
}

export function NextSet({ code }: { code: string }) {
  const save = useSave()
  return <>{save.collections.filter(list => list.codes.includes(code)).map(({ name, codes }) => {
    const next = codes.find(c => !complete(save, c))
    return <a className="underline wrap-anywhere" key={name} href={next ? '#/a/' + next : '#/collections'}>
      {next ? 'Continue ' : 'Completed '}{name}
    </a>
  })}</>
}

function List({ list, shared }: { list: Collection; shared: boolean }) {
  const save = useSave()
  const { name, codes } = list
  const done = codes.filter(code => complete(save, code))
  const next = codes.find(c => !done.includes(c))
  const change = (codes: string[]) => replace(list, { name, codes })
  const url = shared || typeof location === 'undefined' ? '' : appLink() + collectionPath(list)
  return <section className="flex flex-col gap-3 rounded-2xl bg-panel p-5">
    <div className={row}>
      <ChallengeArt kind={next ? 'studio' : 'trophy'} className="w-24" />
      <div className="min-w-0 flex-1">
        <h2 className="text-xl font-bold wrap-anywhere">{name}</h2>
        <p>{done.length} of {codes.length} completed</p>
      </div>
    </div>
    {next && <a className="font-semibold underline" href={'#/a/' + next}>Play next unfinished challenge</a>}
    <ol className="flex flex-col gap-3">
      {codes.map((code, index) => {
        const item = decodeAssignment(code)!
        const title = item.title || 'Untitled challenge'
        return <li className={row} key={code}>
          <a className="mr-auto wrap-anywhere underline" href={'#/a/' + code}>{index + 1}. {title}</a>
          <span>{roundCount(item.parts)} {roundCount(item.parts) === 1 ? 'round' : 'rounds'}{requiresMic(code) && ' (mic)'}{done.includes(code) && ' · Completed'}</span>
          {!shared && <>
            {index > 0 && <Button variant="quiet" onClick={() => {
              const copy = [...codes]
              copy.splice(index, 1)
              copy.splice(index - 1, 0, code)
              change(copy)
            }}>Move up</Button>}
            <Button variant="quiet" onClick={() => {
              if (window.confirm(codes.length === 1 ? 'Remove the last challenge and delete this collection?' : 'Remove this challenge from the collection?')) {
                change(codes.filter(c => c !== code))
              }
            }}>Remove</Button>
          </>}
        </li>
      })}
    </ol>
    {shared ? <Name codes={codes} initial={name} label="Save a private copy" /> : <>
      <details><summary className="cursor-pointer py-2 underline">Manage collection</summary>
        <Name codes={codes} initial={name} original={list} label="Rename" />
        <Button variant="quiet" onClick={() => {
          if (window.confirm('Delete this collection? Your challenge results will stay in Recent.')) change([])
        }}>Delete collection</Button>
      </details>
      <details><summary className="cursor-pointer py-2 underline">Share collection</summary>
        <p>Anyone with this link can play every challenge, including private ones. The name and challenges stay in the link even if you edit or delete this collection. Your scores stay private.</p>
        {url.length > 2000 && <p>Some apps cut long links short. Try a smaller collection if needed.</p>}
        <ShareText text={url} label="Share playable copy" />
      </details>
    </>}
  </section>
}

export function Collections({ token }: { token?: string }) {
  const { collections } = useSave()
  const shared = token !== undefined
  const list = shared ? readCollection(token) : null
  return <main className="flex flex-col gap-5">
    <Tape as="h1" className="text-3xl">{shared ? 'Shared collection' : 'My collections'}</Tape>
    <div className={row}>
      <a href="#/community" className="underline">Back to Community</a>
      {shared && <a href="#/collections" className="underline">My collections</a>}
    </div>
    {shared ? list ? <>
      <p>This link came directly from a player. Progress here is yours. Save a copy to keep it.</p>
      <List list={list} shared />
    </> : <p role="alert">This collection link is invalid or incomplete.</p> : <>
      <p>Choose Add to collection on a challenge to build up to 12 private collections of 16 challenges each. Completion uses your last 60 challenges in Recent.</p>
      {collections.map(item => <List key={item.name} list={item} shared={false} />)}
    </>}
  </main>
}
