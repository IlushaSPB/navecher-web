import { Outlet, ScrollRestoration } from 'react-router-dom'
import { ConsentGate } from '@/features/auth'
import { MetricsTracker } from '../providers/MetricsTracker'
import s from './AppShell.module.css'

// AppShell — корневой макет: колонка приложения, прокрутка (новый экран — сверху, «назад» — где была),
// экран согласия с политикой (если вошедший ещё не соглашался) и счётчик просмотров.
export function AppShell() {
  return (
    <div className={s.column}>
      <ConsentGate>
        <Outlet />
      </ConsentGate>
      <ScrollRestoration />
      <MetricsTracker />
    </div>
  )
}
