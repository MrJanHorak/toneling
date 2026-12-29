import { useState } from 'react'
import { Button } from '../components/ui'
import { getAccount, useAccount } from '../account/account'
import { downloadProgress, MAX_BACKUP_BYTES, preserveCalibration, readBackup } from '../state/backup'
import type { SaveData } from '../state/save'
import { getSave, updateSave, useSave } from '../state/store'

function summary(data: SaveData) {
  const lessons = Object.values(data.path).reduce((sum, n) => sum + n, 0)
  return lessons + ' qualifying lesson rounds, ' + data.favorites.length + ' favorites, ' +
    data.assignments.length + ' recent challenges, best streak ' + data.streak.best
}

export function ProgressBackup() {
  const account = useAccount()
  const save = useSave()
  const [preview, setPreview] = useState<{ before: SaveData; after: SaveData } | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const synced = account.sync === 'saved'
  const target = account.user ? 'account' : 'guest'
  const filename = 'toneling-' + target + '-progress.json'

  async function inspect(file: File) {
    setBusy(true)
    setPreview(null)
    setMessage('')
    try {
      if (file.size > MAX_BACKUP_BYTES) throw Error('Too large')
      const after = readBackup(await file.text())
      setPreview({ before: save, after })
    } catch { setMessage('Choose a complete Toneling progress JSON file up to 2 MB. Nothing was changed.') }
    finally { setBusy(false) }
  }

  function restore() {
    if (!preview) return
    const current = getAccount()
    if (current.user?.uid !== account.user?.uid || current.sync !== 'saved' || getSave() !== preview.before) {
      setPreview(null)
      setMessage('Progress changed. Select the file again to review the latest comparison.')
      return
    }
    try {
      downloadProgress(preview.before, 'toneling-before-restore.json')
      updateSave(data => preserveCalibration(data, preview.after), true)
      setPreview(null)
      setMessage(account.user ? 'Restored in this tab. Check the save status above before leaving.' : 'Guest progress restored in this browser.')
    } catch { setMessage('Restore failed. Check that your browser allows file downloads and local storage.') }
  }

  return <details className="rounded-xl bg-panel p-4 ring-1 ring-line">
    <summary className="cursor-pointer font-semibold">Back up or restore {target} progress</summary>
    <div className="mt-4 flex flex-col items-start gap-3">
      <p>Includes settings, lesson and practice progress, wardrobe, weekly badges, favorites, follows, collections and recent challenge links. Keep the file private. Your creator library and device calibration stay separate. Restore only files you trust.</p>
      <Button onClick={() => downloadProgress(save, filename)}>Download progress</Button>
      {synced ? <label className="flex w-full flex-col gap-2">
        Preview a backup or an unsaved progress download
        <input type="file" className="w-full text-sm" accept=".json,application/json" disabled={busy}
          onChange={e => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void inspect(file)
          }} />
      </label> : <p>Finish syncing or resolve the save problem before restoring.</p>}
      {preview && synced && <div className="flex flex-col gap-2 rounded-xl bg-desk p-4">
        <p><strong>Current</strong> · {summary(preview.before)}</p>
        <p><strong>Backup</strong> · {summary(preview.after)}</p>
        <p>This replaces your {target} progress{account.user ? ' across devices' : ' in this browser'}. The two versions will not be merged. A download of your current progress will start first.</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setPreview(null)}>Cancel</Button>
          <Button variant="primary" onClick={restore}>Replace {target} progress</Button>
        </div>
      </div>}
      {message && <p role="status">{message}</p>}
    </div>
  </details>
}
