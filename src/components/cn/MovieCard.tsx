import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { Genre, Movie, Session } from '@/data/types'
import { formatDate, formatDuration, formatTime } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import MoviePoster from './MoviePoster'
import RatingBadge from './RatingBadge'

interface Props {
  movie: Movie
  genres: Genre[]
  /** Próximos horários; a lista já vem ordenada de `sessionsOfMovie`. */
  sessions?: Session[]
  /** Quantidade total de sessões futuras, para o "+N". */
  sessionCount?: number
}

/**
 * Cartão da vitrine. O que decide a compra é o próximo horário, então ele fica
 * no cartão — o espectador não deveria abrir a página do filme só para
 * descobrir que a próxima sessão é amanhã.
 */
export default function MovieCard({ movie, genres, sessions = [], sessionCount }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const shown = sessions.slice(0, 3)
  const extra = Math.max(0, (sessionCount ?? sessions.length) - shown.length)

  return (
    <article className="surface-card group flex flex-col overflow-hidden rounded-2xl border transition hover:shadow-theme-md">
      <Link to={`/filme/${movie.slug}`} className="block">
        <MoviePoster movie={movie} size="md" showRating />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="flex items-start gap-2">
          <h3 className="min-w-0 flex-1">
            <Link
              to={`/filme/${movie.slug}`}
              className="line-clamp-2 font-semibold text-heading transition group-hover:text-brand-600 dark:group-hover:text-brand-400"
            >
              {movie.title}
            </Link>
          </h3>
          {movie.score > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-warning-50 px-1.5 py-0.5 text-xs font-semibold text-warning-700 dark:bg-warning-500/15 dark:text-warning-400">
              <IconBase name="star" size={12} />
              {movie.score.toFixed(1)}
            </span>
          )}
        </div>

        <p className="mt-1 truncate text-xs text-muted">
          {genres.map((g) => g.name).join(' · ') || t('common.none')}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <IconBase name="clock" size={13} />
            {formatDuration(movie.durationMin)}
          </span>
          <RatingBadge rating={movie.rating} size="sm" />
        </div>

        {movie.status === 'em-breve' ? (
          <p className="mt-4 rounded-lg bg-warning-50 px-3 py-2 text-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400">
            {t('movies.releaseOn', { date: formatDate(movie.releaseAt, lang) })}
          </p>
        ) : shown.length ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {shown.map((session) => (
              <Link
                key={session.id}
                to={`/sessao/${session.id}`}
                className="rounded-lg border border-themed px-2 py-1 text-xs font-medium text-body transition hover:border-brand-400 hover:text-brand-600"
              >
                {formatTime(session.startsAt, lang)}
              </Link>
            ))}
            {extra > 0 && (
              <Link
                to={`/filme/${movie.slug}`}
                className="rounded-lg px-2 py-1 text-xs font-medium text-brand-500 transition hover:text-brand-600"
              >
                +{extra}
              </Link>
            )}
          </div>
        ) : (
          <p className="mt-4 text-xs text-muted">{t('movies.noSessions')}</p>
        )}
      </div>
    </article>
  )
}
