import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { Movie, Room, Session, Theater } from '@/data/types'
import { formatCurrency, formatTime } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import { AudioPill, FormatPill } from './StatusPill'
import OccupancyBar from './OccupancyBar'

interface Props {
  session: Session
  movie?: Movie
  room?: Room
  theater?: Theater
  /** Ocupação de 0 a 1, já calculada por `sessionOccupancy`. */
  occupancy?: number
  seatsLeft?: number
  /** Fim da exibição, para a linha "13h30 — 15h38". */
  endsAt?: string
  to?: string
  /** Nas listas do painel o filme aparece; na página do filme, não. */
  showMovie?: boolean
}

/** Uma linha da grade: horário, formato, sala, ocupação e preço. */
export default function SessionRow({
  session,
  movie,
  room,
  theater,
  occupancy,
  seatsLeft,
  endsAt,
  to,
  showMovie = false,
}: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  const body = (
    <div className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex shrink-0 items-baseline gap-2">
        <span className="text-lg font-bold text-heading">{formatTime(session.startsAt, lang)}</span>
        {endsAt && <span className="text-xs text-muted">→ {formatTime(endsAt, lang)}</span>}
      </div>

      <div className="min-w-0 flex-1">
        {showMovie && movie && (
          <p className="truncate text-sm font-medium text-heading">{movie.title}</p>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <FormatPill format={session.format} />
          <AudioPill audio={session.audio} />
          {room && (
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <IconBase name="seat" size={13} />
              {room.name}
            </span>
          )}
          {theater && <span className="truncate text-xs text-muted">· {theater.name}</span>}
        </div>
      </div>

      {occupancy !== undefined && (
        <div className="w-full shrink-0 sm:w-40">
          <OccupancyBar value={occupancy} size="sm" />
        </div>
      )}

      <div className="shrink-0 text-left sm:text-right">
        <p className="text-sm font-semibold text-heading">
          {formatCurrency(session.priceFull, lang)}
        </p>
        <p className="text-xs text-muted">
          {seatsLeft !== undefined
            ? t('sessions.seatsLeft', { count: seatsLeft })
            : t('sessions.halfFrom', { price: formatCurrency(session.priceHalf, lang) })}
        </p>
      </div>
    </div>
  )

  if (!to) return <div className="border-b border-themed last:border-0">{body}</div>

  return (
    <Link
      to={to}
      className="block border-b border-themed px-1 transition last:border-0 hover:bg-gray-50 dark:hover:bg-white/5"
    >
      {body}
    </Link>
  )
}
