import { rub } from '@/shared/lib/format'
import { Field, SegmentedChoice, TextInput, type ChoiceOption } from '@/shared/ui'
import { NO_KEYS } from '../lib/metrika'
import { depositPercentOf, parseAmount, rentPercentOf } from '../lib/newItem'
import { recommendedIndex, suggestPrice, suggestRent } from '../lib/suggest'
import type { ListingForm } from '../model/useListingForm'
import { FieldError, FormGroup } from './FormGroup'
import s from './form.module.css'

const digits = (text: string) => text.replace(/\D/g, '').slice(0, 9)
// grouped — «30000» → «30 000» прямо в поле
const grouped = (text: string) => (text ? new Intl.NumberFormat('ru-RU').format(Number(text)) : '')

type Suggest = (retail: number, percent: number) => number

// suggestionOptions — ячейки подсказок: сумма от цены в магазине и процент;
// у ячейки recommended (индекс; null — без совета) — «· советуем».
function suggestionOptions(
  retail: number | null,
  percents: number[],
  suggest: Suggest,
  recommended: number | null,
): ChoiceOption<number>[] {
  return percents.map((p, i) => ({
    value: p,
    label: retail === null ? '—' : rub(suggest(retail, p)),
    hint: i === recommended ? `${p}% · советуем` : `${p}%`,
  }))
}

// RetailMetroFields — цена в магазине (от неё подсказки) и метро для встречи.
export function RetailMetroFields({ form }: { form: ListingForm }) {
  const { fields, set, errors, rules } = form
  return (
    <div className={s.pair}>
      <Field label="Цена в магазине, ₽" hint={<FieldError text={errors.priceRetail} />}>
        <TextInput
          className={NO_KEYS}
          inputMode="numeric"
          placeholder="30 000"
          value={grouped(fields.priceRetail)}
          aria-invalid={!!errors.priceRetail}
          onChange={(e) => set('priceRetail', digits(e.target.value))}
        />
      </Field>
      <Field label="Метро для встречи" hint={<FieldError text={errors.metro} />}>
        <TextInput
          className={NO_KEYS}
          value={fields.metro}
          maxLength={rules.limits.metro.max}
          placeholder="Кропоткинская"
          aria-invalid={!!errors.metro}
          onChange={(e) => set('metro', e.target.value)}
        />
      </Field>
    </div>
  )
}

// RentFields — аренда за вечер: подсказки от цены в магазине или своя цена.
export function RentFields({ form }: { form: ListingForm }) {
  const { fields, set, errors, rules } = form
  const retail = parseAmount(fields.priceRetail)
  const pick = (p: number) => {
    set('rentOwn', '')
    set('rentPercent', p)
  }
  return (
    <FormGroup label="Аренда за вечер" error={errors.priceRent}>
      <SegmentedChoice
        label="Аренда за вечер"
        options={suggestionOptions(
          retail,
          rules.rentPercents,
          (r, p) => suggestRent(r, p, rules.limits.priceRent),
          recommendedIndex(rules.rentPercents),
        )}
        value={rentPercentOf(fields, rules)}
        onChange={pick}
      />
      <label className={s.own}>
        <span className={s.ownLabel}>Или своя цена</span>
        <TextInput
          className={NO_KEYS}
          inputMode="numeric"
          placeholder="Например, 5 000 ₽"
          value={grouped(fields.rentOwn)}
          aria-invalid={!!errors.priceRent}
          onChange={(e) => set('rentOwn', digits(e.target.value))}
        />
      </label>
    </FormGroup>
  )
}

// DepositFields — залог: подсказки от цены в магазине.
export function DepositFields({ form }: { form: ListingForm }) {
  const { fields, set, errors, rules } = form
  return (
    <FormGroup
      label="Залог — возвращается после возврата платья"
      hint="Если платье не вернут, залог остаётся у вас."
      error={errors.deposit}
    >
      <SegmentedChoice
        label="Залог"
        options={suggestionOptions(parseAmount(fields.priceRetail), rules.depositPercents, suggestPrice, null)}
        value={depositPercentOf(fields, rules)}
        onChange={(p) => set('depositPercent', p)}
      />
    </FormGroup>
  )
}
