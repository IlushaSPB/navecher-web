import { useConfig } from '@/shared/config'
import { cx } from '@/shared/lib/cx'
import { SIZES } from '@/shared/lib/sizes'
import { Field, SegmentedChoice, SwatchChoice, TextInput } from '@/shared/ui'
import type { ListingForm } from '../model/useListingForm'
import { FieldError, FormGroup } from './FormGroup'
import s from './form.module.css'

const SIZE_OPTIONS = SIZES.map((size) => ({ value: size, label: size }))

// BasicsFields — название и бренд, размер, цвет (цвет нужен фильтру ленты).
export function BasicsFields({ form }: { form: ListingForm }) {
  const { fields, set, errors } = form
  const colors = useConfig().config?.colors ?? []
  return (
    <>
      <div className={cx(s.pair, s.wide)}>
        <Field label="Название" hint={<FieldError text={errors.title} />}>
          <TextInput
            value={fields.title}
            maxLength={80}
            placeholder="Атласное платье с разрезом"
            aria-invalid={!!errors.title}
            onChange={(e) => set('title', e.target.value)}
          />
        </Field>
        <Field label="Бренд" hint={<FieldError text={errors.brand} />}>
          <TextInput
            value={fields.brand}
            maxLength={60}
            aria-invalid={!!errors.brand}
            onChange={(e) => set('brand', e.target.value)}
          />
        </Field>
      </div>
      <FormGroup label="Размер" error={errors.size}>
        <SegmentedChoice label="Размер" options={SIZE_OPTIONS} value={fields.size} onChange={(v) => set('size', v)} />
      </FormGroup>
      <FormGroup label="Цвет" error={errors.color}>
        <SwatchChoice
          label="Цвет"
          options={colors.map((c) => ({ value: c.id, label: c.label, color: c.hex }))}
          value={fields.color}
          onChange={(v) => set('color', colors.find((c) => c.id === v)?.id ?? null)}
        />
      </FormGroup>
    </>
  )
}
