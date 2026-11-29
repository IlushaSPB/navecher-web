import type { ItemSize } from '@/shared/api'

// SIZES — размерная сетка платьев (перечисление size в контракте). Живой список — config.sizesAll;
// этот — запасной, пока /api/config не пришёл, и для проверки сохранённого черновика.
export const SIZES = ['XS', 'S', 'M', 'L', 'XL'] as const satisfies readonly ItemSize[]

export const isItemSize = (v: string): v is ItemSize => (SIZES as readonly string[]).includes(v)
