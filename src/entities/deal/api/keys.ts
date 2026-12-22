// dealKeys — ключи кэша сделок: шаг сделки сбрасывает все (invalidate dealKeys.all).
export const dealKeys = {
  all: ['deals'] as const,
  mine: () => [...dealKeys.all, 'mine'] as const,
  detail: (id: number) => [...dealKeys.all, 'detail', id] as const,
}
