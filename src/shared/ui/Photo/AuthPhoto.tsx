import { useQuery } from '@tanstack/react-query'
import type { ComponentProps } from 'react'
import { authImageQuery } from '@/shared/api'
import { useObjectUrl } from '@/shared/lib/useObjectUrl'
import { Photo } from './Photo'

// AuthPhoto — Photo для картинки, доступной только владельцу: качается с токеном и показывается через blob:.
// Пока грузится или не загрузилась — пудровая подложка, как у Photo.
export function AuthPhoto({ src, ...rest }: ComponentProps<typeof Photo>) {
  const { data } = useQuery({ ...authImageQuery(src), enabled: !!src })
  return <Photo src={useObjectUrl(data)} {...rest} />
}
