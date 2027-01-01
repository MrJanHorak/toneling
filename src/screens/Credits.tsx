import { Tape } from '../components/ui'
import { ATLAS } from '../content/atlas'
import { CATALOG, GROOVE_SOURCE } from '../content/catalog'
import { placeText } from '../game/atlasPrompt'

const link = 'text-cream underline decoration-line underline-offset-4 hover:decoration-cream'

export function Credits() {
  return (
    <main className="flex flex-col gap-6">
      <Tape as="h1" className="self-start text-3xl">Credits</Tape>
      <section className="flex max-w-prose flex-col gap-3 text-pretty text-cream/90">
        <p>
          Stem Unmask melodies come from public domain tune books. The transcriptions reached us through the{' '}
          <a className={link} href="https://www.music21.org/">music21</a> corpus. Only pitches and
          rhythms were used. Tune Atlas melodies are public domain too, and most were written down for this
          game. Some were checked against scores on Wikipedia. Bass and harmony parts are Toneling’s own.
        </p>
        <p>
          Drum loops: <a className={link} href={GROOVE_SOURCE.url}>{GROOVE_SOURCE.name}</a>,{' '}
          <a className={link} href={GROOVE_SOURCE.licenseUrl}>{GROOVE_SOURCE.license}</a>. They were cut
          to loops of one or two bars, quantized, and moved to General MIDI drum sounds.
        </p>
        <p>
          World map: <a className={link} href="https://www.naturalearthdata.com/">Natural Earth</a>, public domain,
          drawn with <a className={link} href="https://d3js.org/">D3</a> and TopoJSON{' '}
          (<a className={link} href="licenses/map.txt">ISC</a>). Borders are simplified and follow the source.
        </p>
        <p>
          Instruments: Fluid (R3) Mono GM by Frank Wen, Michael Cowgill and others, trimmed to 20 sounds,{' '}
          <a className={link} href="licenses/fluidr3mono-gm.txt">MIT</a>. Played by{' '}
          <a className={link} href="https://github.com/spessasus/spessasynth_lib">spessasynth</a>{' '}
          (<a className={link} href="licenses/spessasynth.txt">Apache 2.0</a>) and{' '}
          <a className={link} href="https://tonejs.github.io/">Tone.js</a>{' '}
          (<a className={link} href="licenses/tone.txt">MIT</a>).
        </p>
        <p>
          Privacy &amp; analytics: guest progress stays in your browser, and microphone audio is never
          recorded or uploaded. When analytics are enabled on a deployment, Toneling sends only
          cookieless, anonymous aggregate route views and mode completion counts—no personal data,
          usernames, or challenge codes.
        </p>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Tune Atlas: {ATLAS.length} tunes</h2>
        <p className="max-w-prose text-sm text-pretty text-muted">This list gives answers away.</p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Show the atlas tunes</summary>
          <ul className="grid gap-x-8 gap-y-4 pt-2 md:grid-cols-2">
            {ATLAS.map((t) => (
              <li key={t.id} className="text-sm text-pretty text-muted">
                <p className="text-base font-semibold text-cream">{t.title}, {placeText(t)}</p>
                <p>{t.composerOrTradition}. {t.attribution}</p>
              </li>
            ))}
          </ul>
        </details>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Stem Unmask: {CATALOG.length} tracks</h2>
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
