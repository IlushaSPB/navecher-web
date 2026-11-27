import { useQuery } from '@tanstack/react-query'
import { fetchMyItems } from '../api/api'
import { itemKeys } from '../api/keys'

// useMyItems — «Мой гардероб»: все свои вещи, кроме снятых.
export const useMyItems = () => useQuery({ queryKey: itemKeys.mine(), queryFn: ({ signal }) => fetchMyItems(signal) })
