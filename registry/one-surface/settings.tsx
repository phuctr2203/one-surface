"use client"

import { useId, type ReactNode } from "react"

type SectionProps = {
  title: string
  /** What these settings are about, in one sentence. */
  detail?: string
  children: ReactNode
}

/** A group of settings: what it is about on the left, the settings on the right. */
export function SettingsSection({ title, detail, children }: SectionProps) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="@container w-full border-t border-on-ground/12 py-10 first:border-0 first:pt-0">
      <div className="grid gap-6 @3xl:grid-cols-[2fr_3fr] @3xl:gap-12">
        <div>
          <h2 id={id} className="text-[28px] leading-9 font-medium tracking-[-0.04em]">
            {title}
          </h2>
          {detail && <p className="mt-1.5 max-w-80 text-[16px] leading-6 tracking-[-0.015em] text-pretty text-on-ground-muted">{detail}</p>}
        </div>
        <div className="flex min-w-0 flex-col gap-4">{children}</div>
      </div>
    </section>
  )
}

type RowProps = {
  label: string
  /** What it is set to now, or what it does. */
  detail?: string
  /** A Button, QuickForm, SelectField, or ConfirmAction. For on and off, use a Switch instead of this row. */
  children: ReactNode
}

/** One setting with its control beside it. */
export function SettingRow({ label, detail, children }: RowProps) {
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-48 flex-1">
        <p className="text-[16px] leading-6 tracking-[-0.015em]">{label}</p>
        {detail && <p className="text-[14px] leading-5 tracking-[-0.01em] text-pretty wrap-anywhere text-on-ground-muted">{detail}</p>}
      </div>
      <div className="max-w-full shrink-0">{children}</div>
    </div>
  )
}
