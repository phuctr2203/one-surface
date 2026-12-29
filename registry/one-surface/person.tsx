"use client"

import { fadeIn, usePicture } from "./picture"

export type PersonInfo = { name: string; photo?: string }

const sizes = {
  small: "size-8 text-[14px]",
  medium: "size-10 text-[15px]",
  large: "size-16 text-[24px]",
}

const initials = (name: string) => {
  const words = name.trim().split(/\s+/)
  return [words[0], words.length > 1 ? words.at(-1)! : ""].map((w) => [...w][0] ?? "").join("").toLocaleUpperCase()
}

/** A photo, or initials when there is none or it fails to load. A photo that takes a while fades in over them. */
export function Avatar({ name, photo, size = "medium", className = "" }: PersonInfo & { size?: keyof typeof sizes; className?: string }) {
  const { img, step } = usePicture(photo)
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-quiet font-medium tracking-[-0.03em] text-on-ground select-none ${sizes[size]} ${className}`}>
      <span aria-hidden="true">{initials(name)}</span>
      {photo && step !== "broken" && <img key={photo} ref={img} src={photo} alt="" className={`absolute inset-0 size-full bg-quiet object-cover ${fadeIn(step)}`} />}
    </span>
  )
}

/** Who did it, or who it belongs to. */
export function Person({ name, photo, detail, size = "medium" }: PersonInfo & { detail?: string; size?: "medium" | "large" }) {
  const large = size === "large"
  return (
    <span className={`inline-flex max-w-full items-center ${large ? "gap-4" : "gap-3"}`}>
      <Avatar name={name} photo={photo} size={size} />
      <span className="min-w-0">
        <span title={name} className={`block truncate font-medium ${large ? "text-[28px] leading-9 tracking-[-0.04em]" : "text-[16px] leading-6 tracking-[-0.02em]"}`}>
          {name}
        </span>
        {detail && <span className={`block truncate tracking-[-0.01em] text-on-ground-muted ${large ? "text-[16px] leading-6" : "text-[14px] leading-5"}`}>{detail}</span>}
      </span>
    </span>
  )
}

/** Several people, overlapping. Reads out every name. */
export function People({ people, max = 4 }: { people: PersonInfo[]; max?: number }) {
  const over = people.length - max
  const shown = over > 0 ? people.slice(0, max - 1) : people
  return (
    <span role="img" aria-label={people.map((p) => p.name).join(", ")} title={people.map((p) => p.name).join(", ")} className="inline-flex">
      {shown.map((p, i) => (
        <Avatar key={p.name} {...p} className={`outline-3 outline-ground ${i ? "-ml-1" : ""}`} />
      ))}
      {over > 0 && <span className="-ml-1 grid size-10 place-items-center rounded-full bg-quiet text-[14px] font-medium tracking-[-0.03em] text-on-ground tabular-nums outline-3 outline-ground">+{people.length - shown.length}</span>}
    </span>
  )
}
