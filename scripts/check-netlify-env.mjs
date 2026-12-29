import { readFileSync } from 'node:fs'

// A production deployment without these settings would silently disable accounts.
if (process.env.NETLIFY === 'true' && process.env.CONTEXT === 'production') {
  const example = readFileSync(new URL('../.env.example', import.meta.url), 'utf8')
  const names = [...example.matchAll(/^(VITE_FIREBASE_[A-Z_]+)=/gm)].map(match => match[1])
  const missing = names.filter(name => !process.env[name]?.trim())
  if (!names.length || missing.length) {
    console.error('Check Netlify production build variables. Missing names:', missing.join(', ') || 'see .env.example')
    process.exitCode = 1
  }
}
