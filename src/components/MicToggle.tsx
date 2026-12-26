import type { MicStatus } from '../audio/engine'
import { micSupported } from '../audio/useMicrophone'
import { Toggle } from './ui'

/** The switch for the optional microphone, with what players should know about it. */
export function MicToggle({ label, status, tip, disabled, onToggle }: {
  label: string
  status: MicStatus
  /** Shown while listening. */
  tip: string
  disabled?: boolean
  onToggle: (on: boolean) => void
}) {
  if (!micSupported()) return null
  const note =
    status === 'on' ? `${tip} Your sound is only listened to here, never recorded or sent.`
    : status === 'asking' ? 'Your browser is asking for permission.'
    : status === 'denied' ? 'Your browser blocked the microphone. Allow it in the address bar, then switch this on again.'
    : status === 'failed' ? 'I couldn’t find a working microphone.'
    : null
  return (
    <div className="flex flex-col gap-1">
      <Toggle label={label} checked={status === 'on' || status === 'asking'} disabled={disabled} onChange={onToggle} />
      <p role="status" className="max-w-prose px-2 text-sm text-pretty text-muted empty:hidden">{note}</p>
    </div>
  )
}
