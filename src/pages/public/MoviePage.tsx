import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCinemaStore } from '@/stores/cinema'
import { cnImage } from '@/data/mock'
import {
  formatsAvailable,
  genresOf,
  movieBySlug,
  sessionsOfMovie,
  similarMovies,
} from '@/data/query'
import { formatDate, formatDuration } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import Breadcrumb from '@/components/ui/Breadcrumb'
import MoviePoster from '@/components/cn/MoviePoster'
import RatingBadge from '@/components/cn/RatingBadge'
import SessionPicker from '@/components/cn/SessionPicker'
import { FormatPill, MovieStatusPill } from '@/components/cn/StatusPill'
import NotFoundPage from '@/pages/app/NotFoundPage'

export default function MoviePage() {
  const { slug } = useParams()
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  const movies = useCinemaStore((s) => s.movies)
  const sessions = useCinemaStore((s) => s.sessions)
  const genres = useCinemaStore((s) => s.genres)
  const rooms = useCinemaStore((s) => s.rooms)
  const theaters = useCinemaStore((s) => s.theaters)
  const tickets = useCinemaStore((s) => s.tickets)

  const now = useMemo(() => Date.now(), [])
  const movie = useMemo(() => movieBySlug(movies, slug ?? ''), [movies, slug])

  const movieSessions = useMemo(
    () => (movie ? sessionsOfMovie(sessions, movie.id, true, now) : []),
    [sessions, movie, now]
  )
  const similar = useMemo(
    () => (movie ? similarMovies(movies, movie, 4) : []),
    [movies, movie]
  )
  const movieGenres = movie ? genresOf(movie, genres) : []
  const movieFormats = useMemo(
    () => (movie ? formatsAvailable(movieSessions, movie.id) : []),
    [movieSessions, movie]
  )

  usePageTitle(movie?.title)

  if (!movie) return <NotFoundPage />

  return (
    <div>
      {/* ---- Capa ---- */}
      <section className="relative isolate overflow-hidden border-b border-themed">
        <img
          src={cnImage(movie.backdropSeed, 1600, 900)}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-900/95 via-gray-900/85 to-gray-900/60" />

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="mb-6 [&_*]:!text-white/70">
            <Breadcrumb
              items={[
                { label: t('nav.home'), href: '/', icon: 'home' },
                { label: t('nav.movies'), href: '/filmes' },
                { label: movie.title },
              ]}
            />
          </div>

          <div className="grid gap-8 lg:grid-cols-[auto_1fr]">
            <div className="w-40 shrink-0 sm:w-52">
              <div className="overflow-hidden rounded-2xl border border-white/15 shadow-theme-xl">
                <MoviePoster movie={movie} size="lg" />
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <MovieStatusPill status={movie.status} />
                {movieFormats.map((f) => (
                  <FormatPill key={f} format={f} />
                ))}
              </div>

              <h1 className="mt-3 text-3xl font-bold text-white sm:text-title-md">{movie.title}</h1>
              {movie.originalTitle !== movie.title && (
                <p className="mt-1 text-sm text-white/60">{movie.originalTitle}</p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/75">
                <span className="inline-flex items-center gap-2">
                  <RatingBadge rating={movie.rating} size="sm" />
                  {t(`rating.${movie.rating}`)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <IconBase name="clock" size={15} />
                  {formatDuration(movie.durationMin)}
                </span>
                {movie.score > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <IconBase name="star" size={15} />
                    {movie.score.toFixed(1)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <IconBase name="calendar" size={15} />
                  {formatDate(movie.releaseAt, lang)}
                </span>
              </div>

              <p className="mt-5 max-w-3xl text-base text-white/80">{movie.synopsis}</p>

              <div className="mt-6 flex flex-wrap gap-2">
                {movieGenres.map((genre) => (
                  <Link
                    key={genre.id}
                    to={`/filmes?genero=${genre.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3 py-1 text-xs font-medium text-white/85 transition hover:bg-white/10"
                  >
                    <IconBase name={genre.icon} size={13} />
                    {genre.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          {/* ---- Sessões ---- */}
          <section className="surface-card min-w-0 rounded-2xl border p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-heading">{t('movie.sessionsTitle')}</h2>
            <p className="mt-1 text-sm text-muted">{t('movie.sessionsSubtitle')}</p>
            <div className="mt-5">
              <SessionPicker
                sessions={movieSessions}
                rooms={rooms}
                theaters={theaters}
                tickets={tickets}
                now={now}
              />
            </div>
          </section>

          {/* ---- Ficha técnica ---- */}
          <aside className="min-w-0 space-y-6">
            <section className="surface-card rounded-2xl border p-5">
              <h2 className="text-base font-semibold text-heading">{t('movie.sheet')}</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-3 border-b border-themed pb-3">
                  <dt className="text-muted">{t('movie.director')}</dt>
                  <dd className="text-right font-medium text-body">{movie.director}</dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-themed pb-3">
                  <dt className="text-muted">{t('movie.distributor')}</dt>
                  <dd className="text-right font-medium text-body">{movie.distributor}</dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-themed pb-3">
                  <dt className="text-muted">{t('movie.duration')}</dt>
                  <dd className="text-right font-medium text-body">
                    {formatDuration(movie.durationMin)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t('movie.rating')}</dt>
                  <dd className="text-right font-medium text-body">{t(`rating.${movie.rating}`)}</dd>
                </div>
              </dl>

              {movie.cast.length > 0 && (
                <div className="mt-5 border-t border-themed pt-4">
                  <h3 className="text-sm font-semibold text-heading">{t('movie.cast')}</h3>
                  <ul className="mt-2 space-y-1 text-sm text-muted">
                    {movie.cast.map((person) => (
                      <li key={person}>{person}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {similar.length > 0 && (
              <section className="surface-card rounded-2xl border p-5">
                <h2 className="text-base font-semibold text-heading">{t('movie.similar')}</h2>
                <ul className="mt-4 space-y-4">
                  {similar.map((other) => (
                    <li key={other.id}>
                      <Link to={`/filme/${other.slug}`} className="group flex gap-3">
                        <div className="w-12 shrink-0">
                          <MoviePoster movie={other} size="sm" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-medium text-heading transition group-hover:text-brand-600 dark:group-hover:text-brand-400">
                            {other.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {genresOf(other, genres)
                              .map((g) => g.name)
                              .join(' · ')}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
