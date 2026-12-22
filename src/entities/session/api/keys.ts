// sessionKeys — ключи кэша сессии. ['me'] сбрасывают вход и выход.
export const sessionKeys = {
  me: ['me'] as const,
  loginState: ['loginState'] as const,
}
