"use client"

import { useState, type ButtonHTMLAttributes, type ReactNode } from "react"
import { Shared, Surface } from "./surface"

/** A word in a sentence that grows into what it means. Opens on press, so it works on phones. */
export function Hint({ word, children }: { word: string; children: string }) {
  const [open, setOpen] = useState(false)
  return (
    <Surface quiet inline view={open ? "meaning" : "rest"} label={word} onDismiss={() => setOpen(false)}>
      {open ? (
        <span className="block w-72 max-w-full px-5 py-4 text-left">
          <span className="block text-[24px] leading-8 font-medium tracking-[-0.04em]">
            <Shared id="word">{word}</Shared>
          </span>
          <span className="mt-1 block text-[16px] leading-6 font-normal tracking-[-0.015em] text-pretty text-ink-muted">{children}</span>
        </span>
      ) : (
        <button
          type="button"
          data-inline=""
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="block h-6 cursor-pointer rounded-surface px-2 text-[16px] leading-6 tracking-[-0.015em] transition-colors duration-150 outline-none hover:bg-on-ground/9 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
        >
          <Shared id="word">{word}</Shared>
        </button>
      )}
    </Surface>
  )
}

type HintButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
  /** What it does, in one to three words. */
  label: string
  /** The icon. */
  children: ReactNode
  /** Which way it widens. Use end at the right side of a page. */
  align?: "start" | "end"
}

/** An icon button that widens to say its name when you point at it or reach it by keyboard. */
export function HintButton({ label, children, align = "start", className = "", ...props }: HintButtonProps) {
  return (
    <span className="relative inline-block size-12 shrink-0 align-top">
      <button
        type="button"
        aria-label={label}
        className={`group absolute top-0 flex h-12 w-max min-w-12 cursor-pointer items-center justify-center rounded-surface bg-quiet px-3.5 text-[16px] font-medium tracking-[-0.02em] whitespace-nowrap text-on-ground outline-none hover:z-20 hover:ring-6 hover:ring-ground focus-visible:z-20 focus-visible:ring-6 focus-visible:ring-ground focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus ${align === "end" ? "right-0" : "left-0"} ${className}`}
        {...props}
      >
        <span className="grid size-5 shrink-0 place-items-center">{children}</span>
        <span
          aria-hidden="true"
          className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 ease-[cubic-bezier(.22,1,.36,1)] group-hover:grid-cols-[1fr] group-hover:delay-300 group-focus-visible:grid-cols-[1fr] motion-reduce:transition-none"
        >
          <span className="overflow-hidden">
            <span className="block pr-1 pl-2.5">{label}</span>
          </span>
        </span>
      </button>
    </span>
  )
}
