import { useState } from 'react'
import { createUserWithEmailAndPassword, GoogleAuthProvider, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth'
import { chooseStartingProgress, discardUnsyncedAndReload, discardUnsyncedAndSignOut, downloadUnsynced, leaveAccount, retryLoad, retrySync, useAccount } from '../account/account'
import { auth, sessionReady } from '../account/firebase'
import { Button, Tape } from '../components/ui'
import { field } from './Assigned'

export function AccountBarrier({ children }: { children: React.ReactNode }) {
  const account = useAccount()
  if (account.phase === 'loading') return <main className="mx-auto max-w-lg p-8" role="status">Loading your account…</main>
  if (account.phase === 'choose') return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 p-8">
      <Tape as="h1" className="self-start text-3xl">Welcome to Toneling</Tape>
      <p>Would you like to copy this browser’s guest progress into your new account, or start with an empty account? Your guest progress stays on this device either way.</p>
      <Button variant="primary" onClick={() => void chooseStartingProgress(true)}>Copy guest progress</Button>
      <Button onClick={() => void chooseStartingProgress(false)}>Start fresh</Button>
      <Button variant="quiet" onClick={() => void leaveAccount()}>Sign out</Button>
    </main>
  )
  if (account.phase === 'error') return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 p-8">
      <p role="alert">{account.message}</p>
      {account.user && <><Button onClick={retryLoad}>Try again</Button><Button variant="quiet" onClick={() => void leaveAccount()}>Sign out</Button></>}
      {!account.user && account.sync === 'error' && <>
        <Button onClick={downloadUnsynced}>Download unsaved progress</Button>
        <Button variant="quiet" onClick={() => {
          if (window.confirm('Discard the unsaved progress in this tab? Download a copy first if you want to keep it.')) void discardUnsyncedAndSignOut()
        }}>Discard and return to guest mode</Button>
      </>}
    </main>
  )
  return <>{children}</>
}

export function AccountStatus() {
  const account = useAccount()
  if (account.phase === 'disabled') return null
  return (
    <a href="#/account" className="self-start text-sm underline underline-offset-4">
      {account.user ? `Account · ${account.sync === 'saved' ? 'Saved' : account.sync === 'saving' ? 'Saving…' : 'Action needed'}` : 'Sign in'}
    </a>
  )
}

export function Account() {
  const account = useAccount()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function act(action: () => Promise<unknown>, success?: string) {
    setBusy(true)
    setMessage('')
    try { await sessionReady; await action(); if (success) setMessage(success) }
    catch (error) {
      const code = (error as { code?: string } | null)?.code
      setMessage(code === 'auth/popup-closed-by-user' ? 'Sign-in was cancelled.'
        : code === 'auth/invalid-credential' ? 'Email or password was not accepted.'
        : code === 'auth/email-already-in-use' ? 'An account already uses that email. Try signing in.'
        : code === 'auth/weak-password' ? 'Choose a stronger password.'
        : code === 'auth/unauthorized-domain' ? 'This website address is not authorized for sign-in yet.'
        : 'That didn’t work. Check your details and connection, then try again.')
    } finally { setBusy(false) }
  }

  if (!auth || account.phase === 'disabled') return <main className="p-5">Accounts are not configured yet. Guest practice is available.</main>
  const authClient = auth
  if (account.user) return (
    <main className="flex max-w-lg flex-col gap-4">
      <Tape as="h1" className="self-start text-3xl">Your account</Tape>
      <p>Signed in as {account.user.email ?? 'your Google account'}.</p>
      <p role="status">{account.sync === 'saved' ? 'Progress saved to your account.' : account.sync === 'saving' ? 'Saving progress…'
        : account.sync === 'conflict' ? 'Progress changed on another device. Your recent changes are still in this tab; do not close it. Contact the app owner before continuing.'
        : 'Progress has not synced. Keep this tab open, check your connection, and retry.'}</p>
      {account.sync === 'error' && <Button onClick={retrySync}>Retry sync</Button>}
      {(account.sync === 'error' || account.sync === 'conflict') && <Button onClick={downloadUnsynced}>Download unsaved progress</Button>}
      {account.sync === 'conflict' && <Button onClick={() => {
        if (window.confirm('Discard the unsaved progress in this tab and load the account save? Download a copy first if you want to keep it.')) discardUnsyncedAndReload()
      }}>Discard unsaved progress and reload</Button>}
      {(account.sync === 'error' || account.sync === 'conflict') && <Button onClick={() => {
        if (window.confirm('Discard the unsaved progress in this tab and sign out? Download a copy first if you want to keep it.')) void act(discardUnsyncedAndSignOut)
      }}>Discard unsaved progress and sign out</Button>}
      <Button disabled={account.sync !== 'saved' || busy} onClick={() => void act(leaveAccount)}>Sign out</Button>
      <p className="text-sm text-muted">For shared computers, sign out when finished. Closing this tab also ends your sign-in session.</p>
      <a href="#/" className="underline underline-offset-4">Back to Toneling</a>
      {message && <p role="alert">{message}</p>}
    </main>
  )
  return (
    <main className="flex max-w-lg flex-col gap-4">
      <Tape as="h1" className="self-start text-3xl">Your account</Tape>
      <p>Sign in to save progress across devices, or keep playing as a guest. Sign-in lasts for this tab session.</p>
      <label className="flex flex-col gap-1">Email<input className={field} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="flex flex-col gap-1">Password<input className={field} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" disabled={busy || !email || !password} onClick={() => void act(() => signInWithEmailAndPassword(authClient, email, password))}>Sign in</Button>
        <Button disabled={busy || !email || !password} onClick={() => void act(() => createUserWithEmailAndPassword(authClient, email, password))}>Create account</Button>
        <Button disabled={busy} onClick={() => void act(() => signInWithPopup(authClient, new GoogleAuthProvider()))}>Continue with Google</Button>
      </div>
      <Button variant="quiet" className="self-start" disabled={busy || !email} onClick={() => void act(() => sendPasswordResetEmail(authClient, email), 'If an account exists for that email, check your inbox for a reset link.')}>Forgot password?</Button>
      {message && <p role="status">{message}</p>}
      <a href="#/" className="self-start underline underline-offset-4">Continue as guest</a>
    </main>
  )
}
