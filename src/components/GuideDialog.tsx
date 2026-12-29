import { useId, useRef, type ReactNode } from 'react'

export function GuideDialog({ title, trigger, className, children }: {
  title: string
  trigger: ReactNode
  className: string
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  return <>
    <button type="button" aria-haspopup="dialog" aria-label={title} title={title} className={className}
      onClick={() => dialog.current?.showModal()}>
      {trigger}
    </button>
    <dialog ref={dialog} aria-labelledby={id}
      className="m-auto max-h-[90dvh] w-[min(28rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-line bg-panel text-cream shadow-2xl backdrop:bg-black/75"
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <div className="flex max-h-[89dvh] flex-col">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-2">
          <h2 id={id} className="font-tape text-2xl text-tape">{title}</h2>
          <button type="button" aria-label="Close" className="size-11 shrink-0 rounded-full text-2xl hover:bg-raised"
            onClick={() => dialog.current?.close()}>&times;</button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-4 sm:p-5">{children}</div>
      </div>
    </dialog>
  </>
}
