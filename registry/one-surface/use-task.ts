"use client"

import { useEffect, useRef, useState } from "react"

export type Step = "rest" | "open" | "busy" | "done" | "failed"

/** Runs async work through the views of a surface, then returns it to rest. */
export function useTask(restAfter = 1600) {
  const [step, setStep] = useState<Step>("rest")
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      clearTimeout(timer.current)
    }
  }, [])

  async function run(work: () => Promise<unknown>, onRest?: () => void) {
    setStep("busy")
    try {
      await work()
    } catch {
      if (alive.current) setStep("failed")
      return
    }
    if (!alive.current) return
    setStep("done")
    timer.current = setTimeout(() => {
      setStep("rest")
      onRest?.()
    }, restAfter)
  }

  return { step, setStep, run }
}
