"use client"

import { useState } from "react"
import { arrowKeys, Button, Row, Trigger, Working } from "./button"
import { Shared, Surface, type SurfaceProps } from "./surface"
import { told } from "./told"
import { useTask } from "./use-task"

export type Payment = { id: string; customer: string; amount: number; reason: string }

const usd = (n: number) => `$${n.toLocaleString("en-US")}`

type Props = { payments: Payment[]; onCollect: (payment: Payment) => Promise<unknown>; align?: SurfaceProps["align"]; side?: SurfaceProps["side"] }

export function CollectPayments({ payments, onCollect, align = "center", side }: Props) {
  const { step, setStep, run } = useTask(1800)
  const [picked, setPicked] = useState<Payment>()
  const [settled, setSettled] = useState<string[]>([])
  const left = payments.filter((p) => !settled.includes(p.id))
  const choosing = step === "open" && !picked
  const deciding = !!picked && (step === "open" || step === "failed")
  const view = step === "failed" || deciding ? "payment" : step
  const back = () => {
    setPicked(undefined)
    setStep("open")
  }
  const close = () => {
    setPicked(undefined)
    setStep("rest")
  }

  return (
    <Surface view={view} label="Payments to collect" align={align} side={side} tone={step === "done" ? "done" : "surface"} onDismiss={step === "open" || step === "failed" ? close : undefined}>
      {step === "rest" &&
        (left.length ? (
          <Trigger aria-haspopup="dialog" onClick={() => setStep("open")}>
            <span className="grid size-6 place-items-center rounded-full bg-alert text-[14px] text-on-state">{left.length}</span>
            {left.length === 1 ? "payment to collect" : "payments to collect"}
          </Trigger>
        ) : (
          <span className="flex h-12 items-center justify-center px-5 text-[16px] font-medium tracking-[-0.02em]">All payments collected</span>
        ))}
      {choosing && (
        <div className="w-111 max-w-full p-3" onKeyDown={arrowKeys}>
          {left.map((p, i) => (
            <Row key={p.id} className="h-15" data-autofocus={i === 0 ? "" : undefined} onClick={() => setPicked(p)}>
              <Shared id={`name-${p.id}`} className="overflow-hidden text-ellipsis">{p.customer}</Shared>
              <Shared id={`amount-${p.id}`} className="shrink-0 leading-none tabular-nums">
                {usd(p.amount)}
              </Shared>
            </Row>
          ))}
        </div>
      )}
      {picked && deciding && (
        <div className="w-111 max-w-full p-3">
          <div className="flex flex-col items-start @container px-3.5 pt-3.5 pb-6">
            <Shared id={`name-${picked.id}`} className="text-[16px] leading-6 font-medium tracking-[-0.02em] whitespace-normal!">
              {picked.customer}
            </Shared>
            <Shared id={`amount-${picked.id}`} className="mt-3 leading-none font-medium tracking-[-0.06em] tabular-nums" style={{ fontSize: `min(92px, ${165 / usd(picked.amount).length}cqw)` }}>
              {usd(picked.amount)}
            </Shared>
            <p className="mt-4 text-[16px] leading-6 text-pretty tracking-[-0.015em] text-ink-muted" role={step === "failed" ? "alert" : undefined}>
              {step === "failed" ? "The bank said no again. Nothing was charged." : picked.reason}
            </p>
          </div>
          <div className="flex gap-2">
            <Button look="soft" onClick={back}>
              Back
            </Button>
            <Button data-autofocus="" className="flex-1" onClick={() => run(() => onCollect(picked), () => { setSettled((s) => [...s, picked.id]); setPicked(undefined) })}>
              {step === "failed" ? "Try again" : "Collect now"}
            </Button>
          </div>
        </div>
      )}
      {step === "busy" && <Working label="Collecting payment" />}
      {step === "done" && picked && (
        <span ref={told} className="flex h-12 items-center justify-center gap-1.5 px-5 text-[16px] font-medium tracking-[-0.02em]">
          <Shared id={`amount-${picked.id}`} className="leading-none tabular-nums">
            {usd(picked.amount)}
          </Shared>
          collected
        </span>
      )}
    </Surface>
  )
}
