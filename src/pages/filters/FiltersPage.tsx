import { useNavigate } from 'react-router-dom'
import { dressCount, useItemsTotal } from '@/entities/item'
import { toItemsQuery, useCatalogFilters, useCatalogOptions, useFilterDraft } from '@/features/catalog-filters'
import { rub } from '@/shared/lib/format'
import { useShownMonth } from '@/shared/lib/useShownMonth'
import {
  ActionBar,
  Button,
  HeaderClose,
  HeaderTextAction,
  MonthCalendar,
  RangeSlider,
  Screen,
  Section,
  SegmentedChoice,
  SwatchChoice,
  TaskHeader,
} from '@/shared/ui'

const showLabel = (total: number | null) => {
  if (total === null) return 'Показать платья'
  if (total === 0) return 'Ничего не нашлось'
  return `Показать ${dressCount(total)}`
}

type PriceSectionProps = {
  price: { min: number; max: number; step: number }
  priceMax: number | null // null — без ограничения
  onChange(priceMax: number | null): void
}

// PriceSection — ползунок «цена за вечер, до»; крайнее правое положение — без ограничения цены.
function PriceSection({ price, priceMax, onChange }: PriceSectionProps) {
  const value = Math.min(priceMax ?? price.max, price.max)
  return (
    <Section title="Цена за вечер" aside={`до ${rub(value)}`} loose>
      <RangeSlider
        label="Цена за вечер, до"
        min={price.min}
        max={price.max}
        step={price.step}
        value={value}
        valueText={`до ${rub(value)}`}
        onChange={(v) => onChange(v >= price.max ? null : v)}
      />
    </Section>
  )
}

// FiltersPage — черновик фильтров ленты; в адрес ленты попадает по кнопке «Показать».
export function FiltersPage() {
  const navigate = useNavigate()
  const { filters, hrefTo, today } = useCatalogFilters()
  const { draft, set, toggle, reset } = useFilterDraft(filters)
  const { sizes, colors, price } = useCatalogOptions()
  // today уточняется, когда придут настройки
  const calendar = useShownMonth(draft.date ?? today)
  const { total, pending } = useItemsTotal(toItemsQuery(draft))

  const onReset = () => {
    reset()
    calendar.reset()
  }

  return (
    <Screen>
      <TaskHeader
        title="Фильтры"
        start={<HeaderClose to={hrefTo('/')} back />}
        end={<HeaderTextAction onClick={onReset}>Сбросить</HeaderTextAction>}
      />
      <Section>
        <MonthCalendar
          title="Когда нужно платье"
          month={calendar.month}
          onMonthChange={calendar.setMonth}
          minDate={today}
          selected={draft.date}
          onSelect={(date) => toggle('date', date)}
        />
      </Section>
      <Section title="Размер" loose>
        <SegmentedChoice
          label="Размер"
          options={sizes.map((size) => ({ value: size, label: size }))}
          value={draft.size}
          onChange={(size) => toggle('size', size)}
        />
      </Section>
      <PriceSection price={price} priceMax={draft.priceMax} onChange={(v) => set('priceMax', v)} />
      {colors.length > 0 && (
        <Section title="Цвет" loose>
          <SwatchChoice
            label="Цвет"
            options={colors.map((c) => ({ value: c.id, label: c.label, color: c.hex }))}
            value={draft.color}
            onChange={(color) => toggle('color', color)}
          />
        </Section>
      )}
      <ActionBar divider>
        <Button
          aria-busy={pending}
          disabled={total === 0}
          onClick={() => navigate(hrefTo('/', draft), { replace: true })}
        >
          {showLabel(total)}
        </Button>
      </ActionBar>
    </Screen>
  )
}
