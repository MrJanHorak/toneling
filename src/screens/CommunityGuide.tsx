import { ChallengeArt } from '../components/ChallengeArt'
import { GuideDialog } from '../components/GuideDialog'

export function CommunityGuide() {
  return <GuideDialog title="How Community works"
    className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 text-sm font-semibold text-sequence hover:underline"
    trigger={<><span aria-hidden="true" className="grid size-7 place-items-center rounded-full border border-current">?</span><span className="max-[360px]:sr-only">Guide</span></>}>
    <div className="grid gap-3 text-sm leading-relaxed">
      <section className="flex items-center gap-3">
        <ChallengeArt kind="rhythm" className="w-1/4 max-w-24 shrink-0" />
        <div>
          <h3 className="font-tape text-xl text-key">Play as a guest</h3>
          <p>Pick a challenge and finish all its rounds to earn a stamp. Your progress stays in this browser.</p>
        </div>
      </section>
      <section className="rounded-xl bg-desk p-3">
        <h3 className="font-tape text-xl text-sequence">Earn a weekly pin</h3>
        <p>Finish three rounds by Sunday. Any score counts. Weekly challenges and daily bonuses don’t affect your Daily Practice streak.</p>
      </section>
      <section className="flex items-center gap-3">
        <ChallengeArt kind="studio" className="w-1/4 max-w-24 shrink-0" />
        <div>
          <h3 className="font-tape text-xl text-rhythm">Make your own</h3>
          <p>Anyone can create and send a link. To publish, sign in before editing, save your challenge and choose <strong>Share with Community</strong> for review.</p>
        </div>
      </section>
      <div className="divide-y divide-line border-t border-line">
        <details>
          <summary className="cursor-pointer py-3 font-semibold">Favorites, Recent and collections</summary>
          <p className="pb-3">Keep 40 favorites and follow 20 creators. Recent holds your last 60 challenges and their scores. Group sets in Collections. Anyone with a collection link can play every set in it, including private ones.</p>
        </details>
        <details>
          <summary className="cursor-pointer py-3 font-semibold">Remixes, reactions and badges</summary>
          <p className="pb-3">Remix a copy when the creator allows it. Sign in to react to published sets. Creators see counts without names. Approved sets count toward creator badges, even without a public alias.</p>
        </details>
        <details>
          <summary className="cursor-pointer py-3 font-semibold">Check or withdraw a submission</summary>
          <p>In Saved challenges, refresh sharing status to see the decision. Withdrawing removes the public listing. Existing links still work.</p>
        </details>
      </div>
    </div>
  </GuideDialog>
}
