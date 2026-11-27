import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { Movie, Room, Session, Theater, Ticket } from '@/data/types'
import { formatCurrency, formatDate, formatTime } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import MoviePoster from './MoviePoster'
import { AudioPill, FormatPill, KindPill, TicketStatusPill } from './StatusPill'

interface Props {
  ticket: Ticket
  session?: Session
  movie?: Movie
  room?: Room
  theater?: Theater
  /** Só o ingresso de sessão futura pode ser cancelado. */
  onCancel?: (ticket: Ticket) => void
}

/**
 * Ingresso do espectador. O código de retirada fica em destaque porque é o que
 * o totem pede — o resto do cartão é contexto para achar o ingresso certo.
 */
export default function TicketCard({ ticket, session, movie, room, theater, onCancel }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  return (
    <article className="surface-card overflow-hidden rounded-2xl border">
      <div className="flex gap-4 p-4">
        {movie && (
          <Link to={`/filme/${movie.slug}`} className="w-20 shrink-0">
            <MoviePoster movie={movie} size="sm" />
          </Link>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 flex-1 truncate font-semibold text-heading">
              {movie?.title ?? '—'}
            </h3>
            <TicketStatusPill status={ticket.status} />
          </div>

          <p className="mt-1 truncate text-xs text-muted">
            {theater?.name ?? '—'} · {room?.name ?? '—'}
          </p>

          {session && (
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-body">
              <span className="inline-flex items-center gap-1.5">
                <IconBase name="calendar" size={14} />
                {formatDate(session.startsAt, lang)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <IconBase name="clock" size={14} />
                {formatTime(session.startsAt, lang)}
              </span>
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {session && <FormatPill format={session.format} />}
            {session && <AudioPill audio={session.audio} />}
            <KindPill kind={ticket.kind} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-themed bg-gray-50 px-4 py-3 dark:bg-white/5">
        <div className="flex items-center gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted">{t('tickets.seat')}</p>
            <p className="font-bold text-heading">{ticket.seat}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted">{t('tickets.code')}</p>
            <p className="inline-flex items-center gap-1.5 font-mono font-bold text-heading">
              <IconBase name="qr" size={14} />
              {ticket.code}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted">{t('common.total')}</p>
            <p className="font-bold text-heading">{formatCurrency(ticket.price, lang)}</p>
          </div>
        </div>

        {onCancel && ticket.status === 'valido' && (
          <button
            type="button"
            onClick={() => onCancel(ticket)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-themed px-3 py-1.5 text-xs font-medium text-body transition hover:border-error-300 hover:text-error-500"
          >
            <IconBase name="ban" size={14} />
            {t('tickets.cancel')}
          </button>
        )}
      </div>
    </article>
  )
}
