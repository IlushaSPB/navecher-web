// Кука сессии в моках — как у сервера: nv_session, HttpOnly. MSW хранит её сам и отдаёт резолверам в cookies.
// В значении — «поколение»: resetMockSessions (между тестами) делает все выданные куки недействительными,
// а в браузере (npm run dev:mock) поколение 0 переживает перезагрузку страницы.
export const SESSION_COOKIE = 'nv_session'

let generation = 0

const cookieValue = () => `mock-cookie-${generation}`

// sessionCookie / clearedSessionCookie — заголовок Set-Cookie: выдать куку или стереть её.
export const sessionCookie = () => `${SESSION_COOKIE}=${cookieValue()}; Path=/; HttpOnly; SameSite=Lax`
export const clearedSessionCookie = () => `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`

export const hasMockSessionCookie = (cookies: Record<string, string>) => cookies[SESSION_COOKIE] === cookieValue()

// resetMockSessions — забыть все выданные куки (вызывается после каждого теста).
export function resetMockSessions() {
  generation += 1
}
