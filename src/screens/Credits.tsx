import { Tape } from '../components/ui'
import { CATALOG, GROOVE_SOURCE } from '../content/catalog'

const link = 'text-cream underline decoration-line underline-offset-4 hover:decoration-cream'

export function Credits() {
  return (
    <main className="flex flex-col gap-6">
      <Tape as="h1" className="self-start text-3xl">Credits</Tape>
      <section className="flex max-w-prose flex-col gap-3 text-pretty text-cream/90">
        <p>
          Melodies come from public domain tune books. The transcriptions reached us through the{' '}
          <a className={link} href="https://www.music21.org/">music21</a> corpus. Only pitches and
          rhythms were used. Bass and harmony parts are Toneling’s own.
        </p>
        <p>
          Drum loops: <a className={link} href={GROOVE_SOURCE.url}>{GROOVE_SOURCE.name}</a>,{' '}
          <a className={link} href={GROOVE_SOURCE.licenseUrl}>{GROOVE_SOURCE.license}</a>. They were cut
          to loops of one or two bars, quantized, and moved to General MIDI drum sounds.
        </p>
        <p>
          Instruments: Fluid (R3) Mono GM by Frank Wen, Michael Cowgill and others, trimmed to 15 sounds,{' '}
          <a className={link} href="licenses/fluidr3mono-gm.txt">MIT</a>. Played by{' '}
          <a className={link} href="https://github.com/spessasus/spessasynth_lib">spessasynth</a>{' '}
          (<a className={link} href="licenses/spessasynth.txt">Apache 2.0</a>) and{' '}
          <a className={link} href="https://tonejs.github.io/">Tone.js</a>{' '}
          (<a className={link} href="licenses/tone.txt">MIT</a>).
        </p>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">All {CATALOG.length} tracks</h2>
        <ul className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          {CATALOG.map((t) => (
            <li key={t.id} className="text-sm text-pretty text-muted">
              <p className="text-base font-semibold text-cream">{t.title}</p>
              <p>{t.attribution}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
