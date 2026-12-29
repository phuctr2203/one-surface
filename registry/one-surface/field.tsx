import type { ReactNode } from "react"

export type FieldProps = {
  label: string
  /** Help shown under the field. An error takes its place. */
  hint?: string
  /** What is wrong and how to fix it. */
  error?: string
}

/** The quiet box that becomes the surface while you are in it. */
export const FIELD =
  "group/field bg-quiet text-on-ground transition-[background-color] duration-200 ease-out focus-within:bg-surface focus-within:text-ink outline-2 -outline-offset-2 outline-transparent motion-reduce:transition-none has-[:is(input,textarea):disabled]:bg-quiet/50 has-[:is(input,textarea):disabled]:text-on-ground-muted has-[[aria-invalid=true]]:not-focus-within:outline-on-ground-alert"

export const INPUT =
  "min-w-0 flex-1 bg-transparent text-[16px] leading-6 tracking-[-0.015em] outline-none placeholder:text-on-ground-muted group-focus-within/field:placeholder:text-ink-muted disabled:cursor-not-allowed autofill:[-webkit-text-fill-color:currentColor] autofill:[transition:background-color_99999s]"

export const noteId = (id: string, { hint, error }: { hint?: string; error?: string }) => (hint || error ? `${id}-note` : undefined)

export function Field({ id, label, hint, error, off, children }: FieldProps & { id: string; off?: boolean; children: ReactNode }) {
  return (
    <div data-off={off || undefined} className="flex w-full flex-col">
      <label htmlFor={id} className="self-start px-5 pb-2 text-[14px] leading-5 font-medium tracking-[-0.01em]">
        {label}
      </label>
      {children}
      <FieldNote id={id} hint={hint} error={error} />
    </div>
  )
}

export function FieldNote({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  if (!hint && !error) return null
  return (
    <p id={`${id}-note`} role={error ? "alert" : undefined} className={`px-5 pt-2 text-[14px] leading-5 text-pretty tracking-[-0.01em] ${error ? "text-on-ground-alert" : "text-on-ground-muted"}`}>
      {error ?? hint}
    </p>
  )
}
