import { Navigate, useParams } from 'react-router-dom'

// Запрос арендатора глазами владелицы — это та же сделка: старые ссылки /requests/:id ведут на её страницу.
export function OwnerRequestPage() {
  const { id = '' } = useParams()
  return <Navigate to={`/deals/${id}`} replace />
}
