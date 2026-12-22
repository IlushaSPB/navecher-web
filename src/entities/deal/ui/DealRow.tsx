import { Link } from 'react-router-dom'
import type { Deal } from '@/shared/api'
import { dateShort } from '@/shared/lib/format'
import { AuthPhoto, StatusTag } from '@/shared/ui'
import { DEAL_STATUS } from '../lib/status'
import s from './DealRow.module.css'

// DealRow — сделка в списке: фото платья, название, вечер и вторая сторона, статус. Касание — страница сделки.
export function DealRow({ deal }: { deal: Deal }) {
  const status = DEAL_STATUS[deal.status]
  const who = deal.role === 'owner' ? `арендатор ${deal.counterpart.displayName}` : deal.counterpart.displayName
  return (
    <li className={s.row}>
      <Link to={`/deals/${deal.id}`} className={s.link}>
        {/* фото платья сделки отдаётся только сторонам — грузим с токеном */}
        <AuthPhoto className={s.thumb} src={deal.item.photo} alt="" />
        <span className={s.text}>
          <span className={s.title}>{deal.item.title}</span>
          <span className={s.meta}>
            {dateShort(deal.day)} · {who}
          </span>
        </span>
        <StatusTag tone={status.tone}>{status.label}</StatusTag>
      </Link>
    </li>
  )
}
