import { lazy, Suspense, useState, type ReactNode } from 'react';
import { ProgressBackup } from './ProgressBackup';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import {
  chooseStartingProgress,
  discardUnsyncedAndReload,
  discardUnsyncedAndSignOut,
  downloadUnsynced,
  leaveAccount,
  retryLoad,
  retrySync,
  useAccount,
} from '../account/account';
import { auth, sessionReady, setSignInPersistence } from '../account/firebase';
import { Toneling } from '../components/Toneling';
import { Button, Segmented, Tape } from '../components/ui';
import { AccountProgress } from './AccountProgress';
import { field } from '../components/ui';

const PlayerProfile = lazy(() =>
  import('./PlayerProfile').then((m) => ({ default: m.PlayerProfile })),
);

export function AccountBarrier({ children }: { children: React.ReactNode }) {
  const account = useAccount();
  if (account.phase === 'loading')
    return (
      <main className='mx-auto max-w-lg p-8' role='status'>
        Loading your account…
      </main>
    );
  if (account.phase === 'choose')
    return (
      <main className='mx-auto flex max-w-lg flex-col gap-4 p-8'>
        <Tape as='h1' className='self-start text-3xl'>
          Welcome to Toneling
        </Tape>
        <p>
          Would you like to copy this browser’s guest progress into your new
          account, or start with an empty account? Your guest progress stays on
          this device either way.
        </p>
        <Button
          variant='primary'
          onClick={() => void chooseStartingProgress(true)}
        >
          Copy guest progress
        </Button>
        <Button onClick={() => void chooseStartingProgress(false)}>
          Start fresh
        </Button>
        <Button variant='quiet' onClick={() => void leaveAccount()}>
          Sign out
        </Button>
      </main>
    );
  if (account.phase === 'error')
    return (
      <main className='mx-auto flex max-w-lg flex-col gap-4 p-8'>
        <p role='alert'>{account.message}</p>
        {account.user && (
          <>
            <Button onClick={retryLoad}>Try again</Button>
            <Button variant='quiet' onClick={() => void leaveAccount()}>
              Sign out
            </Button>
          </>
        )}
        {!account.user && account.sync === 'error' && (
          <>
            <Button onClick={downloadUnsynced}>
              Download unsaved progress
            </Button>
            <Button
              variant='quiet'
              onClick={() => {
                if (
                  window.confirm(
                    'Discard the unsaved progress in this tab? Download a copy first if you want to keep it.',
                  )
                )
                  void discardUnsyncedAndSignOut();
              }}
            >
              Discard and return to guest mode
            </Button>
          </>
        )}
      </main>
    );
  return <>{children}</>;
}

export function AccountStatus({ current }: { current: boolean }) {
  const account = useAccount();
  if (account.phase === 'disabled') return null;
  return (
    <a
      href='#/account'
      aria-current={current ? 'page' : undefined}
      className='inline-flex min-h-11 items-center gap-2 hover:brightness-110'
    >
      <Tape className='text-xl'>{account.user ? 'Account' : 'Sign in'}</Tape>
      {account.user &&
        (account.sync === 'error' || account.sync === 'conflict') && (
          <span
            role='alert'
            className='rounded-full bg-key px-2 text-sm font-bold text-ink'
          >
            <span aria-hidden='true'>!</span>
            <span className='sr-only'>
              Progress needs attention. Open Account for details.
            </span>
          </span>
        )}
    </a>
  );
}

function AccountPanel({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <main
      className={`mx-auto flex w-full flex-col gap-5 rounded-2xl bg-panel p-5 ring-1 ring-line ring-inset sm:p-8 ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
    >
      <div className='flex items-center gap-4'>
        {!wide && <Toneling mood='ready' className='w-16 shrink-0 sm:w-20' />}
        <Tape as='h1' className='text-3xl sm:text-4xl'>
          {title}
        </Tape>
      </div>
      {children}
    </main>
  );
}

export function Account() {
  const account = useAccount();
  const [mode, setMode] = useState<'sign-in' | 'create'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sharedComputer, setSharedComputer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function act(action: () => Promise<unknown>, success?: string) {
    setBusy(true);
    setMessage('');
    try {
      await sessionReady;
      await action();
      if (success) setMessage(success);
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      setMessage(
        code === 'auth/popup-closed-by-user'
          ? 'Sign-in was cancelled.'
          : code === 'auth/invalid-credential'
            ? 'Email or password was not accepted.'
            : code === 'auth/email-already-in-use'
              ? 'An account already uses that email. Try signing in.'
              : code === 'auth/weak-password'
                ? 'Choose a stronger password.'
                : code === 'auth/unauthorized-domain'
                  ? 'This website address is not authorized for sign-in yet.'
                  : 'That didn’t work. Check your details and connection, then try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (!auth || account.phase === 'disabled')
    return (
      <main className='flex flex-col gap-4 p-5'>
        <Tape as='h1' className='self-start text-3xl'>
          Account
        </Tape>
        <p>Accounts are not configured yet. Guest practice is available.</p>
        <a className='underline' href='#/'>
          Practice as a guest
        </a>
      </main>
    );
  const authClient = auth;
  if (account.user)
    return (
      <AccountPanel title='Your profile' wide>
        <Suspense fallback={<p>Loading profile...</p>}>
          <PlayerProfile key={account.user.uid} uid={account.user.uid} />
        </Suspense>
        <div className='flex flex-col gap-2 rounded-xl bg-desk p-4'>
          <p className='wrap-break-word'>
            Signed in as{' '}
            <strong>{account.user.email ?? 'your Google account'}</strong>.
          </p>
          <p role='status' className='text-sm text-muted'>
            {account.sync === 'saved'
              ? 'Progress saved to your account.'
              : account.sync === 'saving'
                ? 'Saving progress…'
                : account.sync === 'conflict'
                  ? 'Progress changed on another device. Your recent changes are still in this tab; do not close it. Download your unsaved progress before reloading. You can preview it below after reloading.'
                  : 'Progress has not synced. Keep this tab open, check your connection, and retry.'}
          </p>
        </div>
        {account.sync === 'error' && (
          <Button onClick={retrySync}>Retry sync</Button>
        )}
        {(account.sync === 'error' || account.sync === 'conflict') && (
          <Button onClick={downloadUnsynced}>Download unsaved progress</Button>
        )}
        {account.sync === 'conflict' && (
          <Button
            onClick={() => {
              if (
                window.confirm(
                  'Discard the unsaved progress in this tab and load the account save? Download a copy first if you want to keep it.',
                )
              )
                discardUnsyncedAndReload();
            }}
          >
            Discard unsaved progress and reload
          </Button>
        )}
        {(account.sync === 'error' || account.sync === 'conflict') && (
          <Button
            onClick={() => {
              if (
                window.confirm(
                  'Discard the unsaved progress in this tab and sign out? Download a copy first if you want to keep it.',
                )
              )
                void act(discardUnsyncedAndSignOut);
            }}
          >
            Discard unsaved progress and sign out
          </Button>
        )}
        <AccountProgress />
        <ProgressBackup key={account.user.uid} />
        <a
          href='#/challenge'
          className='inline-flex min-h-11 items-center self-start font-semibold underline decoration-line underline-offset-4 hover:decoration-cream'
        >
          Create or open a challenge
        </a>
        <Button
          className='self-start'
          disabled={account.sync !== 'saved' || busy}
          onClick={() => void act(leaveAccount)}
        >
          Sign out
        </Button>
        <p className='text-sm text-muted'>
          Signing out returns this browser to its separate guest save. On a shared computer, sign out when you finish playing.
        </p>
        {message && <p role='alert'>{message}</p>}
      </AccountPanel>
    );
  const creating = mode === 'create';
  const cleanEmail = email.trim();
  return (
    <AccountPanel title='Your account'>
      <p className='text-pretty text-cream/90'>
        Save your progress and challenges across devices.
      </p>
      <fieldset disabled={busy}>
        <Segmented
          label='Account action'
          value={mode}
          options={[
            { value: 'sign-in', label: 'Sign in' },
            { value: 'create', label: 'Create account' },
          ]}
          onChange={(next) => {
            setMode(next);
            setPassword('');
            setMessage('');
          }}
        />
      </fieldset>
      <form
        className='flex flex-col gap-4'
        onSubmit={(event) => {
          event.preventDefault();
          if (busy || !cleanEmail || !password) return;
          void act(async () => {
            await setSignInPersistence(sharedComputer);
            return creating
              ? createUserWithEmailAndPassword(authClient, cleanEmail, password)
              : signInWithEmailAndPassword(authClient, cleanEmail, password);
          });
        }}
      >
        <label className='flex flex-col gap-1.5 text-sm text-muted'>
          Email
          <input
            className={field}
            name='email'
            type='email'
            autoComplete='email'
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className='flex flex-col gap-1.5 text-sm text-muted'>
          Password
          <input
            className={field}
            name='password'
            type='password'
            autoComplete={creating ? 'new-password' : 'current-password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label className='flex min-h-11 items-center gap-2.5 text-sm text-cream/90'>
          <input
            type='checkbox'
            checked={sharedComputer}
            onChange={(e) => setSharedComputer(e.target.checked)}
          />
          This is a shared computer (sign out when I close this browser)
        </label>
        <Button
          variant='primary'
          type='submit'
          disabled={busy || !cleanEmail || !password}
        >
          {creating ? 'Create account' : 'Sign in'}
        </Button>
        {!creating && (
          <Button
            variant='quiet'
            className='self-start'
            disabled={busy || !cleanEmail}
            onClick={() =>
              void act(
                () => sendPasswordResetEmail(authClient, cleanEmail),
                'If an account exists for that email, check your inbox for a reset link.',
              )
            }
          >
            Forgot password?
          </Button>
        )}
      </form>
      <div className='flex flex-col gap-4 border-t border-line pt-4'>
        <Button
          disabled={busy}
          onClick={() =>
            void act(async () => {
              await setSignInPersistence(sharedComputer);
              return signInWithPopup(authClient, new GoogleAuthProvider());
            })
          }
        >
          Continue with Google
        </Button>
        <a
          href='#/'
          className='inline-flex min-h-11 items-center self-center text-sm underline decoration-line underline-offset-4 hover:decoration-cream'
        >
          Continue as guest
        </a>
      </div>
      {message && (
        <p role='status' className='rounded-xl bg-desk p-3 text-sm'>
          {message}
        </p>
      )}
    </AccountPanel>
  );
}
