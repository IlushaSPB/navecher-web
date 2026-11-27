import { useEffect, useState } from 'react'

// useObjectUrl — адрес blob: для <img>; освобождается, когда blob сменился или компонент ушёл с экрана.
export function useObjectUrl(blob: Blob | undefined): string {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!blob) return setUrl('')
    const next = URL.createObjectURL(blob)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [blob])
  return url
}
