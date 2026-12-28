import { MAX_FAVORITES } from '../state/save'
import { updateSave, useSave } from '../state/store'
import { Button } from './ui'

export function Favorite({ code }: { code: string }) {
  const { favorites } = useSave()
  const saved = favorites.includes(code)
  const full = !saved && favorites.length >= MAX_FAVORITES
  return <Button variant="quiet" disabled={full} onClick={() => updateSave(data => ({
    ...data, favorites: data.favorites.includes(code)
      ? data.favorites.filter(c => c !== code)
      : [code, ...data.favorites].slice(0, MAX_FAVORITES),
  }))}>{saved ? 'Remove favorite' : full ? 'Favorites full' : 'Add to favorites'}</Button>
}
