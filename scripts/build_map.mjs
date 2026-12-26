// Writes src/content/world.json: Natural Earth 1:110m countries (public domain, via the
// world-atlas package) with ISO-3166-1 alpha-2 codes as ids and all names removed.
//
//   node scripts/build_map.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import iso from 'iso-3166-1'

const require = createRequire(import.meta.url)
const topology = JSON.parse(readFileSync(require.resolve('world-atlas/countries-110m.json'), 'utf8'))
/** Drawn by Natural Earth but without an ISO code. XK is the code in common use for Kosovo. */
const EXTRA = { Kosovo: 'XK' }

const { countries } = topology.objects
for (const geometry of countries.geometries) {
  const { name } = geometry.properties
  const code = geometry.id ? iso.whereNumeric(geometry.id)?.alpha2 : EXTRA[name]
  delete geometry.properties
  delete geometry.id
  if (code) geometry.id = code
  else console.log(`No code, so not selectable: ${name}`)
}
topology.objects = { countries }
writeFileSync(new URL('../src/content/world.json', import.meta.url), JSON.stringify(topology))
console.log(`${countries.geometries.length} shapes`)
