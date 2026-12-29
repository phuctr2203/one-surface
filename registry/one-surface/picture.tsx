"use client"

import { useLayoutEffect, useRef, useState, type ImgHTMLAttributes } from "react"

type Step = "start" | "coming" | "arriving" | "there" | "broken"

/** Classes for an img that lies over its stand-in. Only how see-through it is changes. */
export const fadeIn = (step: Step) => (step === "coming" || step === "broken" ? "opacity-0" : step === "arriving" ? "transition-opacity duration-450 ease-out motion-reduce:transition-none" : "")

/**
 * Follows an img while it loads. Put `img` on it as ref, and the address as key.
 * It is "coming" only once we know that it isn't there yet, so a page without JavaScript shows its photos too.
 */
export function usePicture(src?: string) {
  const img = useRef<HTMLImageElement>(null)
  const waiting = useRef<number>(undefined)
  const [now, setNow] = useState<{ src?: string; step: Step }>({ src, step: "start" })

  useLayoutEffect(() => {
    waiting.current ??= performance.now()
    const since = waiting.current
    const el = img.current
    if (!el) return
    let gone = false
    let timer: ReturnType<typeof setTimeout>
    const to = (step: Step) => {
      if (gone) return
      if (step !== "coming") waiting.current = undefined
      setNow({ src, step })
    }
    /** What comes at once, for example out of the browser's cache, is simply there. */
    const isQuick = () => performance.now() - since < 100
    const show = async () => {
      // A photo that is loaded but not decoded would come in with a jerk.
      await Promise.race([el.decode().catch(() => {}), new Promise((r) => setTimeout(r, 500))])
      if (gone) return
      if (isQuick()) return to("there")
      // Reading it makes sure that the browser has seen it hidden, or there is nothing to fade from.
      getComputedStyle(el).opacity
      to("arriving")
      timer = setTimeout(() => to("there"), 500)
    }
    const fail = () => to("broken")

    if (el.complete && el.naturalWidth && isQuick()) to("there")
    else {
      to("coming")
      el.addEventListener("load", show)
      el.addEventListener("error", fail)
      // It may have come, or failed, before anyone listened. Some drawings have no width of their own, and are fine.
      if (el.complete) el.decode().then(show, fail)
    }
    return () => {
      gone = true
      clearTimeout(timer)
      el.removeEventListener("load", show)
      el.removeEventListener("error", fail)
    }
  }, [src])

  return { img, step: now.src === src ? now.step : "start" }
}

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> & {
  /** Leave it out while you don't know the address yet. */
  src?: string
  /** What is on it. People read it when the photo doesn't load. Leave it empty when the photo only decorates. */
  alt: string
  /** Width divided by height, such as 4 / 3. The place is kept from the start. Without it, width and height are used. */
  ratio?: number
  /** A tiny version, about 20 pixels wide, as an address or a data URI. It is shown blurred until the photo is there. */
  small?: string
}

/** A photo that holds its place, then sharpens. Nothing around it jumps, and one that fails says what was on it. */
export function Picture({ src, alt, ratio, small, className = "", ...props }: Props) {
  const { img, step } = usePicture(src)
  const shape = ratio ?? (Number(props.width) / Number(props.height) || undefined)
  const fit = shape ? "absolute inset-0 size-full object-cover" : "relative block size-full object-cover"
  return (
    <span style={{ aspectRatio: shape }} className={`relative block w-full overflow-clip rounded-surface bg-quiet text-on-ground-muted ${className}`}>
      {small && step !== "there" && step !== "broken" && <img src={small} alt="" aria-hidden="true" className="absolute inset-0 size-full scale-120 object-cover blur-lg" />}
      {src && <img key={src} ref={img} decoding="async" {...props} src={src} alt={alt} className={`${fit} ${fadeIn(step)}`} />}
      {step === "broken" && alt && (
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center p-4 text-center text-[14px] leading-5 tracking-[-0.01em] text-pretty">
          {alt}
        </span>
      )}
    </span>
  )
}
