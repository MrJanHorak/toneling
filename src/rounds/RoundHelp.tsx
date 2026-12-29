import { useDailyMode } from './DailyMode'
import { useRef } from 'react'
import { Tape } from '../components/ui'
import type { ChallengePrompt } from '../game/customMusic'
import { roundName } from '../screens/skills'

function instructions(prompt: ChallengePrompt): string[] {
  if ('custom' in prompt) {
    switch (prompt.custom) {
      case 'five': return [
        'Listen to five notes and enter them in order. Use the octave buttons to reach every key from A0 to C8. C4 is middle C.',
        'Tap a slot to replace a note. Compare your guess with the puzzle, then check it. Each answer note counts once, with exact keys matched first.',
        'Solve in five guesses. Earn 5,000 points on the first try, then 1,000 fewer per extra guess. An unsolved puzzle scores zero.',
      ]
      case 'tempo': return ['Play the creator’s rhythm and listen for its steady beat.', 'Set the tempo dial and use Hear my tempo to compare.', 'Lock in your guess to reveal the creator’s BPM.']
      case 'tuner': return ['Hear the creator’s melody at its original pitch.', 'Play the shifted melody and move the pitch slider until it matches.', 'Check the tuning. You have up to three tries.']
      case 'sing': return ['Play the creator’s melody and remember the notes in order.', 'Turn on your microphone, press Start singing, and sing each note long enough to register. Leave a short gap between repeated notes.', 'Check your singing after every note is captured. This round scores the note sequence, not timing.']
    }
  }
  if (prompt.skill === 'rhythm' && prompt.pulse) return ['Listen to the pulse. Start your turn and wait for four count-in clicks.', 'Tap eight steady beats on the pad or spacebar. The clicks and beat lights stop while you tap.']
  if (prompt.skill === 'sequence' && prompt.missing !== undefined) return ['Listen to the full melody.', 'Fill the empty slot. The other notes are fixed. You get two tries.']
  if (prompt.skill === 'sequence' && prompt.memory) return ['Listen, remember the notes and enter them in order.', 'Each part starts with three notes. Each round adds one, up to eight. A longer part starts a new melody after six rounds.']
  switch (prompt.skill) {
    case 'key':
      return [
        'Play the tune. Listen for the note where it feels finished. That note is home.',
        'Tap a key on the wheel to hear its chord, then check the key that best matches the tune.',
        'If a guess misses, use Toneling’s clue and listen again.',
      ]
    case 'rhythm':
      return [
        'Listen to the pattern and feel its steady beat.',
        'Press Tap it back, wait for the four count-in clicks, then tap the pad or spacebar in time. You can enable the microphone to clap instead.',
        'If this round asks for tempo, set the dial and lock in your guess after tapping.',
      ]
    case 'sequence':
      return prompt.tier === 0 ? [
        'Play the melody after the opening chord.',
        'For every move between notes, choose Up, Same, or Down. One arrow describes one move.',
        'Check your arrows. You can change marked mistakes for a second try.',
      ] : [
        'Play the melody and use the opening chord as your home note.',
        'Choose one scale note per slot. Skip pauses between notes. Replay the melody or tonic drone as needed. Singing is optional.',
        'Check your notes. You can adjust marked mistakes for a second try.',
      ]
    case 'unmask':
      return [
        'Start with the drums. Listen for the pulse and choose how the beat is grouped.',
        'Tap along or use the tempo dial to guess the speed.',
        'As instruments join, listen for the musical home and choose its key on the wheel.',
      ]
    case 'atlas':
      return [
        'Play the tune and listen for clues in its sound. More clues open after you place pins.',
        'Place a pin on the map, or choose a country from the list, then check your guess.',
        'Use the direction and distance clues to try again. You can reveal the answer after a guess.',
      ]
    case 'tuner':
      return prompt.level === 3 ? [
        'Listen to the original opening and remember its true pitch.',
        'Play the shifted melody, then move the pitch control until it matches your memory.',
        'Lock in your adjustment. You can replay before choosing.',
      ] : [
        'Play the tune and listen for the melody that sounds out of tune with the band.',
        'Move the pitch control until the melody settles into place, then lock in your adjustment.',
        'Listen again as often as you need before choosing.',
      ]
    case 'odd':
      if (prompt.quiz) return [prompt.quiz.triad ? 'Let the whole chord play, then choose major, minor, diminished or augmented.' : 'Play Original and Changed all the way through. Count from one and choose the position where the pitch changed.', 'You can replay the sound. Choosing an answer immediately uses one of your two tries.']
      return [
        `Play all five clips. Four match, and one differs in ${prompt.kind === 'sound' ? 'instrument sound' : prompt.kind === 'chord' ? 'chord quality' : prompt.kind === 'rhythm' ? 'rhythm' : 'melody'}.`,
        'Tap any number to replay its clip. Choose the one that differs, then check your answer.',
        'After a miss, Toneling gives you a clue. You have up to three picks.',
      ]
  }
}

/** Native dialog keeps keyboard focus inside the explanation and supports Escape to close. */
export function RoundHelp({ prompt }: { prompt: ChallengePrompt }) {
  const daily = useDailyMode()
  const dialog = useRef<HTMLDialogElement>(null)
  const title = `How to play ${roundName(prompt)}`
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}
        className="inline-flex min-h-11 items-center gap-2 self-end rounded-lg px-2 text-sm font-semibold text-cream underline decoration-line underline-offset-4 hover:decoration-cream"
        aria-label={title}>
        <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-full border border-line text-base">?</span>
        How to play
      </button>
      <dialog ref={dialog} aria-labelledby="round-help-title"
        onClick={(event) => { if (event.target === dialog.current) dialog.current.close() }}
        className="m-auto max-h-[90dvh] w-[min(32rem,calc(100%-2rem))] overflow-y-auto rounded-2xl border border-line bg-panel p-5 text-cream shadow-2xl backdrop:bg-black/70 sm:p-7">
        <div className="flex flex-col gap-5">
          <Tape as="h2" className="self-start text-2xl"><span id="round-help-title">{title}</span></Tape>
          <ol className="list-decimal space-y-3 pl-5 text-pretty text-cream/90">
            {(daily && prompt.skill === 'atlas'
              ? ['Listen and place a pin or select a country. Check your guess. You have four tries.', 'After two misses, the warmth meter tells you how close you are. Showing the answer ends the round.']
              : daily && prompt.skill === 'key'
                ? ['Listen and compare chords on the wheel.', 'You have three tries. A warmth hint appears after two misses.']
                : instructions(prompt)).map((step) => <li key={step}>{step}</li>)}
          </ol>
          <p className="text-sm text-muted">You can listen again before answering.</p>
          <button type="button" onClick={() => dialog.current?.close()}
            className="min-h-11 self-end rounded-lg bg-key px-5 font-semibold text-ink hover:brightness-110">Got it</button>
        </div>
      </dialog>
    </>
  )
}
