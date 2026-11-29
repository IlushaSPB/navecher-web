import { MEASUREMENT_LABELS, type MeasurementKey } from '@/entities/item'
import { Field, SegmentedChoice, TextArea, TextInput } from '@/shared/ui'
import { NO_KEYS } from '../lib/metrika'
import type { ListingFields } from '../model/types'
import type { ListingForm } from '../model/useListingForm'
import { FieldError, FormGroup } from './FormGroup'
import s from './form.module.css'

const CONDITIONS: { value: NonNullable<ListingFields['condition']>; label: string }[] = [
  { value: 'new_tag', label: 'С биркой' },
  { value: 'worn_few', label: '1–2 выхода' },
  { value: 'has_flaws', label: 'Есть нюансы' },
]

const MEASURES = Object.keys(MEASUREMENT_LABELS) as MeasurementKey[]

// MeasureFields — замеры в сантиметрах: необязательные, только цифры.
export function MeasureFields({ form }: { form: ListingForm }) {
  const { fields, set, errors } = form
  const error = MEASURES.map((k) => errors[`measurements.${k}`]).find(Boolean)
  return (
    <FormGroup label="Замеры, см" error={error}>
      <div className={s.measures}>
        {MEASURES.map((k) => (
          <label key={k} className={s.measure}>
            {MEASUREMENT_LABELS[k]}
            <TextInput
              className={NO_KEYS}
              inputMode="numeric"
              maxLength={3}
              value={fields.measurements[k]}
              aria-invalid={!!errors[`measurements.${k}`]}
              onChange={(e) => set('measurements', { ...fields.measurements, [k]: e.target.value.replace(/\D/g, '') })}
            />
          </label>
        ))}
      </div>
    </FormGroup>
  )
}

// ConditionFields — состояние и текст под ним: при «Есть нюансы» описание обязательно.
export function ConditionFields({ form }: { form: ListingForm }) {
  const { fields, set, errors, rules } = form
  const flaws = fields.condition === 'has_flaws'
  return (
    <>
      <FormGroup label="Состояние" error={errors.condition}>
        <SegmentedChoice
          label="Состояние"
          options={CONDITIONS}
          value={fields.condition}
          onChange={(v) => set('condition', v)}
        />
      </FormGroup>
      <div className={s.group}>
        <Field label={flaws ? 'Какие нюансы' : 'Комментарий'} hint={<FieldError text={errors.notes} />}>
          <TextArea
            className={NO_KEYS}
            value={fields.notes}
            maxLength={rules.limits.notes.max}
            rows={2}
            placeholder={flaws ? 'Затяжка у шва, пятнышко на подоле — всё видно на фото' : 'Необязательно'}
            aria-invalid={!!errors.notes}
            required={flaws}
            onChange={(e) => set('notes', e.target.value)}
          />
        </Field>
      </div>
    </>
  )
}
