import { useEffect, useState } from "react"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { t } from "@/lib/i18n"
import { isMockupTime } from "@/lib/model"

export function MockupTimeField({ value, onChange, disabled = false }: {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])

  return <Field data-disabled={disabled}>
    <FieldLabel htmlFor="mockup-time">{t("Hora del mockup")}</FieldLabel>
    <Input id="mockup-time" type="time" step={60} value={draft} disabled={disabled}
      onChange={event => {
        const time = event.target.value
        setDraft(time)
        if (isMockupTime(time)) onChange(time)
      }}
      onBlur={() => setDraft(value)}/>
  </Field>
}
