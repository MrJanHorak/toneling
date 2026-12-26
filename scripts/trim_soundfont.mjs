// Cuts FluidR3Mono_GM.sf3 (Debian/Ubuntu package fluidr3mono-gm-soundfont, MIT) down to
// the band Toneling uses. Samples stay compressed exactly as they were.
//
//   node scripts/trim_soundfont.mjs FluidR3Mono_GM.sf3 src/assets/band.sf3
import { readFileSync, writeFileSync } from 'node:fs'
import { BasicSoundBank, SoundBankLoader } from 'spessasynth_core'

const [input, output] = process.argv.slice(2)
/** GM program → lowest and highest key played. Keep in step with src/content/band.ts. */
const PROGRAMS = {
  0: [43, 79], 4: [43, 79], 20: [43, 79], 24: [43, 79], 25: [43, 90], // harmony (25 also leads)
  32: [26, 57], 33: [26, 57], 35: [26, 57], // bass
  21: [50, 90], 22: [50, 90], 71: [50, 90], 73: [50, 90], 105: [50, 90], 110: [50, 90], // melody
  15: [50, 90], 52: [50, 90], 56: [50, 90], 107: [50, 90], 109: [50, 90], // melody, atlas only
}
const grooves = JSON.parse(readFileSync(new URL('../src/content/grooves.json', import.meta.url), 'utf8'))
const drumKeys = new Set(grooves.flatMap((g) => g.hits.map(([, midi]) => midi)))

await BasicSoundBank.ready
const file = readFileSync(input)
const bank = SoundBankLoader.fromArrayBuffer(
  file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
)
const velocities = new Set(Array.from({ length: 127 }, (_, i) => i + 1))
const keep = new Map()
for (const preset of bank.presets) {
  if (preset.bankMSB !== 0 || preset.bankLSB !== 0) continue
  if (preset.isGMGSDrum) {
    if (preset.program === 0) keep.set(preset, new Map([...drumKeys].map((k) => [k, velocities])))
  } else if (PROGRAMS[preset.program]) {
    const [low, high] = PROGRAMS[preset.program]
    keep.set(
      preset,
      new Map(Array.from({ length: high - low + 1 }, (_, i) => [low + i, velocities])),
    )
  }
}
bank.trim(keep)
bank.soundBankInfo.name = 'Toneling band (trimmed FluidR3Mono GM, MIT)'
const result = Buffer.from(bank.writeSF3())
writeFileSync(output, result)
console.log([...keep.keys()].map((p) => p.name).join(', '))
console.log(`${(result.length / 1e6).toFixed(2)} MB, ${bank.samples.length} samples`)
