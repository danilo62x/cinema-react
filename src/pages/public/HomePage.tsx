import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCinemaStore } from '@/stores/cinema'
import { cnImage } from '@/data/mock'
import {
  comingSoon,
  featuredMovie,
  genresOf,
  moviesOnDay,
  sessionCountOfMovie,
  sessionCountToday,
  sessionsOfMovie,
  startOfDay,
} from '@/data/query'
import { formatDate, formatDuration, formatNumber } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import ModalBase from '@/components/ui/ModalBase'
import MovieCard from '@/components/cn/MovieCard'
import MoviePoster from '@/components/cn/MoviePoster'
import RatingBadge from '@/components/cn/RatingBadge'
import ComboCard from '@/components/cn/ComboCard'

export default function HomePage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle()

  const movies = useCinemaStore((s) => s.movies)
  const sessions = useCinemaStore((s) => s.sessions)
  const genres = useCinemaStore((s) => s.genres)
  const theaters = useCinemaStore((s) => s.theaters)
  const rooms = useCinemaStore((s) => s.rooms)
  const combos = useCinemaStore((s) => s.combos)

  // Um único "agora" para a página inteira: a home mistura grade de hoje,
  // estreias e contagem de sessões, e todas essas contas têm de olhar para o
  // mesmo instante.
  const now = useMemo(() => Date.now(), [])
  const [trailerOpen, setTrailerOpen] = useState(false)

  const featured = useMemo(() => featuredMovie(movies), [movies])
  const featuredGenres = useMemo(
    () => (featured ? genresOf(featured, genres) : []),
    [featured, genres]
  )
  const featuredSessions = useMemo(
    () => (featured ? sessionsOfMovie(sessions, featured.id, true, now) : []),
    [sessions, featured, now]
  )

  const today = useMemo(() => moviesOnDay(sessions, movies, startOfDay(now)), [sessions, movies, now])
  const soon = useMemo(() => comingSoon(movies).slice(0, 4), [movies])

  const stats = [
    {
      icon: 'film',
      label: t('home.stats.movies'),
      value: formatNumber(movies.filter((m) => m.status === 'em-cartaz').length, lang),
    },
    {
      icon: 'calendar',
      label: t('home.stats.sessionsToday'),
      value: formatNumber(sessionCountToday(sessions, now), lang),
    },
    { icon: 'store', label: t('home.stats.theaters'), value: formatNumber(theaters.length, lang) },
    { icon: 'seat', label: t('home.stats.rooms'), value: formatNumber(rooms.length, lang) },
  ]

  return (
    <div>
      {/* ---- Filme em destaque ---- */}
      {featured && (
        <section className="relative isolate overflow-hidden border-b border-themed">
          <img
            src={cnImage(featured.backdropSeed, 1600, 900)}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          {/* Degradê em vez de véu chapado: o texto fica legível à esquerda e a
              cena do filme continua aparecendo à direita. */}
          <div className="absolute inset-0 bg-gradient-to-r from-gray-900/95 via-gray-900/85 to-gray-900/55" />

          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur">
                  <IconBase name="star" size={13} />
                  {t('home.hero.eyebrow')}
                </p>
                <h1 className="mt-5 text-3xl font-bold text-white sm:text-title-md lg:text-title-lg">
                  {featured.title}
                </h1>
                {featured.originalTitle !== featured.title && (
                  <p className="mt-1 text-sm text-white/60">{featured.originalTitle}</p>
                )}
                <p className="mt-4 max-w-2xl text-base text-white/80">{featured.synopsis}</p>

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/70">
                  <span className="inline-flex items-center gap-2">
                    <RatingBadge rating={featured.rating} size="sm" />
                    {t(`rating.${featured.rating}`)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <IconBase name="clock" size={15} />
                    {formatDuration(featured.durationMin)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <IconBase name="star" size={15} />
                    {featured.score.toFixed(1)}
                  </span>
                  <span className="truncate">{featuredGenres.map((g) => g.name).join(' · ')}</span>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    to={`/filme/${featured.slug}`}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
                  >
                    <IconBase name="ticket" size={16} />
                    {t('home.hero.cta', { count: featuredSessions.length })}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setTrailerOpen(true)}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/30 px-5 text-sm font-medium text-white transition hover:bg-white/10"
                  >
                    <IconBase name="play" size={16} />
                    {t('home.hero.trailer')}
                  </button>
                </div>
              </div>

              <div className="mx-auto w-52 sm:w-64 lg:w-full lg:max-w-xs">
                <div className="overflow-hidden rounded-2xl border border-white/15 shadow-theme-xl">
                  <MoviePoster movie={featured} size="lg" />
                </div>
                <p className="mt-3 text-center text-xs text-white/60">
                  {t('home.hero.distributor', { name: featured.distributor })}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ---- Em cartaz hoje ---- */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-title-sm font-bold text-heading">{t('home.today.title')}</h2>
            <p className="mt-1 text-sm text-muted">{t('home.today.subtitle')}</p>
          </div>
          <Link
            to="/filmes"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-500 hover:text-brand-600"
          >
            {t('common.viewAll')}
            <IconBase name="arrow-right" size={15} />
          </Link>
        </div>

        {today.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {today.slice(0, 8).map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                genres={genresOf(movie, genres)}
                sessions={sessionsOfMovie(sessions, movie.id, true, now)}
                sessionCount={sessionCountOfMovie(sessions, movie.id, now)}
              />
            ))}
          </div>
        ) : (
          <div className="surface-card mt-6 rounded-2xl border">
            <EmptyState
              icon="calendar"
              title={t('home.today.empty')}
              description={t('home.today.emptyDesc')}
            />
          </div>
        )}
      </section>

      {/* ---- Estreias ---- */}
      <section className="border-y border-themed bg-gray-50 py-14 dark:bg-gray-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-title-sm font-bold text-heading">{t('home.soon.title')}</h2>
          <p className="mt-1 text-sm text-muted">{t('home.soon.subtitle')}</p>

          {soon.length ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {soon.map((movie) => (
                <Link
                  key={movie.id}
                  to={`/filme/${movie.slug}`}
                  className="surface-card group flex gap-4 rounded-2xl border p-4 transition hover:shadow-theme-md"
                >
                  <div className="w-16 shrink-0">
                    <MoviePoster movie={movie} size="sm" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 text-sm font-semibold text-heading transition group-hover:text-brand-600 dark:group-hover:text-brand-400">
                      {movie.title}
                    </h3>
                    <p className="mt-1 truncate text-xs text-muted">
                      {genresOf(movie, genres)
                        .map((g) => g.name)
                        .join(' · ')}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-brand-400">
                      <IconBase name="calendar" size={13} />
                      {formatDate(movie.releaseAt, lang)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="surface-card mt-6 rounded-2xl border">
              <EmptyState icon="film" title={t('home.soon.empty')} />
            </div>
          )}
        </div>
      </section>

      {/* ---- Bomboniere ---- */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-title-sm font-bold text-heading">{t('home.combos.title')}</h2>
            <p className="mt-1 text-sm text-muted">{t('home.combos.subtitle')}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm text-muted">
            <IconBase name="popcorn" size={16} />
            {t('home.combos.hint')}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {combos.map((combo) => (
            <ComboCard key={combo.id} combo={combo} />
          ))}
        </div>
      </section>

      {/* ---- Cinemas da rede ---- */}
      <section className="border-t border-themed bg-gray-50 py-14 dark:bg-gray-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-title-sm font-bold text-heading">{t('home.theaters.title')}</h2>
          <p className="mt-1 text-sm text-muted">{t('home.theaters.subtitle')}</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {theaters.map((theater) => {
              const theaterRooms = rooms.filter((r) => r.theaterId === theater.id)
              return (
                <article key={theater.id} className="surface-card rounded-2xl border p-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                    <IconBase name="store" size={20} />
                  </span>
                  <h3 className="mt-4 font-semibold text-heading">{theater.name}</h3>
                  <p className="mt-1 text-sm text-muted">{theater.city}</p>
                  <p className="mt-2 text-xs text-muted">{theater.address}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {theaterRooms.map((room) => (
                      <span
                        key={room.id}
                        className="rounded-lg border border-themed px-2 py-1 text-[11px] font-medium text-body"
                      >
                        {room.name}
                      </span>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="surface-card flex items-center gap-4 rounded-2xl border p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                  <IconBase name={stat.icon} size={20} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xl font-bold text-heading">{stat.value}</p>
                  <p className="truncate text-xs text-muted">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---- Trailer ---- */}
      <ModalBase
        open={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        size="xl"
        title={featured ? t('home.hero.trailerOf', { title: featured.title }) : ''}
      >
        {featured && (
          <div className="relative isolate overflow-hidden rounded-xl">
            <img
              src={cnImage(featured.backdropSeed, 1280, 720)}
              alt={featured.title}
              className="aspect-video w-full object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900/50">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-gray-900">
                <IconBase name="play" size={28} />
              </span>
            </div>
            <p className="relative bg-gray-900 px-4 py-3 text-xs text-white/70">
              {t('home.hero.trailerHint')}
            </p>
          </div>
        )}
      </ModalBase>
    </div>
  )
}
