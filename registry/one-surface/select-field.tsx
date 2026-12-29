"use client"

import { useState } from "react"
import { arrowKeys, Row } from "./button"
import type { FieldProps } from "./field"
import { LIST, PickerField } from "./picker-field"
import { Shared } from "./surface"

type Option = string | { value: string; label: string }

type Props = FieldProps & {
  options: Option[]
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
}

const read = (o: Option) => (typeof o === "string" ? { value: o, label: o } : o)

/** The field becomes its own list, and the choice travels back into place. */
export function SelectField({ options, value, onChange, placeholder = "Choose one", ...field }: Props) {
  const [open, setOpen] = useState(false)
  const list = options.map(read)
  const picked = list.find((o) => o.value === value)

  return (
    <PickerField
      {...field}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      popup="listbox"
      icon="list"
      placeholder={placeholder}
      valueText={picked?.label}
      face={picked && <Shared id={picked.value}>{picked.label}</Shared>}
    >
      <div className="py-3 pr-3">
        <div role="listbox" aria-label={field.label} data-scroll="" className={LIST} onKeyDown={arrowKeys}>
          {list.map((o) => (
            <Row
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              data-autofocus={o.value === value ? "" : undefined}
              className="font-normal! aria-selected:bg-sunken"
              onClick={() => {
                onChange(o.value)
                setOpen(false)
              }}
            >
              <Shared id={o.value}>{o.label}</Shared>
            </Row>
          ))}
        </div>
      </div>
    </PickerField>
  )
}
