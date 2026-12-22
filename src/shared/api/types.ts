// Типы ответов API. Источник правды — navecher-api/api/openapi.yaml:
// schema.gen.ts генерирует `npm run api:types` (руками не править), здесь — короткие имена для кода.
// Имя типа = имя схемы в контракте: одно слово на понятие во фронте, бэке и спеке.
import type { components } from './schema.gen'

type S = components['schemas']

export type SiteConfig = S['SiteConfig']
export type Category = S['Category']
export type SizeCount = S['SizeCount']
export type Color = S['Color']

export type User = S['User']
export type Login = S['Login']
// Метка входа через виджет: уходит в data-auth-url (&state=), сервер сверяет её со своей HttpOnly-кукой.
export type LoginState = S['LoginState']
// Пользователь из Telegram Login Widget — отправляется на сервер как есть, сервер проверяет hash.
export type WidgetUser = S['WidgetUser']

// ItemPreview — платье в ленте. photo — адрес обложки, пусто — фото нет.
export type ItemPreview = S['ItemPreview']
export type ItemsPage = S['ItemsPage']
export type ItemColor = S['ItemColor']
export type ItemCondition = S['Item']['condition']
// Measurements — замеры в сантиметрах; если чисел нет, text — как написала владелица.
export type Measurements = S['Measurements']
export type ItemOwner = S['ItemOwner']
// Item — карточка платья целиком.
export type Item = S['Item']
// Availability — занятые вечера платья за месяц.
export type Availability = S['Availability']

// ItemsQuery — query GET /api/items (listItems); пустые не отправляются. date — YYYY-MM-DD, не раньше сегодня.
// Не выводим из контракта: size и color здесь — строки из адреса, в контракте — перечисления.
export type ItemsQuery = {
  date?: string
  size?: string
  priceMax?: number
  color?: string
  limit?: number
  offset?: number
}

// Размещение платья (listing). ListingRules — правила формы из /api/config → listing, limits — пределы полей.
export type ListingRules = S['ListingRules']
export type ListingLimits = S['ListingLimits']
export type Range = S['Range']
// Upload — загруженное фото: id уходит в NewItem.photos, url — превью только для автора.
export type Upload = S['Upload']
// NewItem — тело «Разместить платье»; NewItemMeasurements — замеры числами или null.
export type NewItem = S['NewItem']
export type NewItemMeasurements = S['NewItemMeasurements']
export type ItemSize = NewItem['size']
export type CreatedItem = S['CreatedItem']
// MyItem — вещь в «Моём гардеробе» со статусом проверки.
export type MyItem = S['MyItem']
export type MyItemStatus = MyItem['status']

// Сделка (deal): запрос на вечер → подтверждение → передача → возврат → завершение.
// actions — что я могу сделать сейчас (их считает сервер: кнопки показываем только эти).
export type Deal = S['Deal']
export type DealStatus = S['DealStatus']
export type DealAction = S['DealAction']
export type DealRole = Deal['role']
export type NewDeal = S['NewDeal']
// DealRules — правила запроса на вечер из /api/config → deal.
export type DealRules = S['DealRules']
