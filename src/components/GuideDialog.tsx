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

export function GuideTopic({ title, icon, color, initiallyOpen = false, children }: {
  title: string
  icon: ReactNode
  color: string
  initiallyOpen?: boolean
  children: ReactNode
}) {
  return (
    <details open={initiallyOpen}
      onToggle={event => {
        const topic = event.currentTarget
        if (topic.open && topic.contains(document.activeElement)) topic.scrollIntoView({ block: 'nearest' })
      }}
      className={'group rounded-xl border border-line bg-desk/60 open:border-current/60 open:bg-desk ' + color}>
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-white/5 [&::-webkit-details-marker]:hidden">
        {icon}
        <span className="flex-1 font-tape text-xl leading-tight text-balance">{title}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="mr-1 size-5 shrink-0 group-open:rotate-180 motion-safe:transition-transform">
          <path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="px-4 pt-1 pb-4 text-sm leading-relaxed text-cream">{children}</div>
    </details>
  )
}
