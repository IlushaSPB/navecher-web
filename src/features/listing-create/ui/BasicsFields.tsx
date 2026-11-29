import { useConfig } from '@/shared/config'
import { cx } from '@/shared/lib/cx'
import { isItemSize, SIZES } from '@/shared/lib/sizes'
import { Field, SegmentedChoice, SwatchChoice, TextInput } from '@/shared/ui'
import { NO_KEYS } from '../lib/metrika'
import type { ListingForm } from '../model/useListingForm'
import { FieldError, FormGroup } from './FormGroup'
import s from './form.module.css'

// BasicsFields — название и бренд, размер, цвет (цвет нужен фильтру ленты). Размеры и цвета — из /api/config.
export function BasicsFields({ form }: { form: ListingForm }) {
  const { fields, set, errors, rules } = form
  const { config } = useConfig()
  const colors = config?.colors ?? []
  const sizes = (config?.sizesAll ?? SIZES).filter(isItemSize).map((size) => ({ value: size, label: size }))
  return (
    <>
      <div className={cx(s.pair, s.wide)}>
        <Field label="Название" hint={<FieldError text={errors.title} />}>
          <TextInput
            className={NO_KEYS}
            value={fields.title}
            maxLength={rules.limits.title.max}
            placeholder="Атласное платье с разрезом"
            aria-invalid={!!errors.title}
            onChange={(e) => set('title', e.target.value)}
          />
        </Field>
        <Field label="Бренд" hint={<FieldError text={errors.brand} />}>
          <TextInput
            className={NO_KEYS}
            value={fields.brand}
            maxLength={rules.limits.brand.max}
            aria-invalid={!!errors.brand}
            onChange={(e) => set('brand', e.target.value)}
          />
        </Field>
      </div>
      <FormGroup label="Размер" error={errors.size}>
        <SegmentedChoice label="Размер" options={sizes} value={fields.size} onChange={(v) => set('size', v)} />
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
