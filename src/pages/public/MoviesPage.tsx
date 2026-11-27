import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCinemaStore } from '@/stores/cinema'
import { useUiStore } from '@/stores/ui'
import {
  formatsAvailable,
  genresOf,
  scheduleDays,
  searchMovies,
  sessionCountOfMovie,
  sessionsOfDay,
  sessionsOfMovie,
  sortMovies,
  type MovieSort,
} from '@/data/query'
import { formatDate, formatDuration } from '@/lib/format'
import type { SessionFormat } from '@/data/types'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import MovieCard from '@/components/cn/MovieCard'
import MoviePoster from '@/components/cn/MoviePoster'
import RatingBadge from '@/components/cn/RatingBadge'
import { MovieStatusPill } from '@/components/cn/StatusPill'

const SORTS: MovieSort[] = ['estreia', 'nota', 'titulo', 'duracao']

export default function MoviesPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle(t('movies.title'))

  const movies = useCinemaStore((s) => s.movies)
  const sessions = useCinemaStore((s) => s.sessions)
  const genres = useCinemaStore((s) => s.genres)

  const view = useUiStore((s) => s.movieView)
  const setView = useUiStore((s) => s.setMovieView)

  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<MovieSort>('estreia')

  const now = useMemo(() => Date.now(), [])
  const days = useMemo(() => scheduleDays(sessions, now), [sessions, now])
  const formats = useMemo(() => formatsAvailable(sessions), [sessions])

  const genreSlug = params.get('genero') ?? ''
  const format = params.get('formato') ?? ''
  const day = params.get('dia') ?? ''

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  /**
   * O filtro por dia e por formato não olha o cadastro do filme: ele olha a
   * grade. Um filme só aparece em "sexta, IMAX" se existir sessão IMAX na
   * sexta — é assim que o espectador raciocina.
   */
  const rows = useMemo(() => {
    const dayMs = day ? Number(day) : null
    const idsOnDay =
      dayMs !== null ? new Set(sessionsOfDay(sessions, dayMs).map((s) => s.movieId)) : null
    const idsOnFormat = format
      ? new Set(sessions.filter((s) => s.format === (format as SessionFormat)).map((s) => s.movieId))
      : null

    let list = movies.filter((m) => m.status !== 'encerrado')
    if (genreSlug) {
      const genre = genres.find((g) => g.slug === genreSlug)
      list = genre ? list.filter((m) => m.genreIds.includes(genre.id)) : []
    }
    if (idsOnDay) list = list.filter((m) => idsOnDay.has(m.id))
    if (idsOnFormat) list = list.filter((m) => idsOnFormat.has(m.id))
    return sortMovies(searchMovies(list, search), sort)
  }, [movies, sessions, genres, genreSlug, format, day, search, sort])

  const dayLabel = (dayMs: number) => {
    const today = new Date(now)
    today.setHours(0, 0, 0, 0)
    const diff = Math.round((dayMs - today.getTime()) / 86_400_000)
    if (diff === 0) return t('common.today')
    if (diff === 1) return t('common.tomorrow')
    return formatDate(new Date(dayMs).toISOString(), lang)
  }

  const clearAll = () => {
    setParams(new URLSearchParams(), { replace: true })
    setSearch('')
    setSort('estreia')
  }

  const hasFilters = Boolean(genreSlug || format || day || search)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="text-title-sm font-bold text-heading">{t('movies.title')}</h1>
        <p className="mt-1 text-sm text-muted">{t('movies.subtitle')}</p>
      </header>

      <FilterBar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={t('movies.searchPlaceholder')}
        action={
          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="rounded-lg border border-themed px-3 py-2 text-xs font-medium text-body transition hover:text-brand-600"
              >
                {t('common.clearFilters')}
              </button>
            )}
            <div className="flex rounded-lg border border-themed p-0.5">
              <button
                type="button"
                onClick={() => setView('grid')}
                aria-label={t('common.grid')}
                className={`rounded-md p-1.5 transition ${
                  view === 'grid' ? 'bg-brand-500 text-white' : 'text-muted hover:text-body'
                }`}
              >
                <IconBase name="grid" size={16} />
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                aria-label={t('common.list')}
                className={`rounded-md p-1.5 transition ${
                  view === 'list' ? 'bg-brand-500 text-white' : 'text-muted hover:text-body'
                }`}
              >
                <IconBase name="list" size={16} />
              </button>
            </div>
          </div>
        }
      >
        <FilterSelect
          value={genreSlug}
          onChange={(v) => setParam('genero', v)}
          label={t('common.genre')}
        >
          <option value="">{t('common.all')}</option>
          {genres.map((genre) => (
            <option key={genre.id} value={genre.slug}>
              {genre.name}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect
          value={format}
          onChange={(v) => setParam('formato', v)}
          label={t('common.format')}
        >
          <option value="">{t('common.all')}</option>
          {formats.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect value={day} onChange={(v) => setParam('dia', v)} label={t('common.day')}>
          <option value="">{t('common.all')}</option>
          {days.map((d) => (
            <option key={d} value={String(d)}>
              {dayLabel(d)}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect
          value={sort}
          onChange={(v) => setSort(v as MovieSort)}
          label={t('common.sortBy')}
        >
          {SORTS.map((s) => (
            <option key={s} value={s}>
              {t(`movies.sort.${s}`)}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      <p className="mb-4 text-sm text-muted">{t('movies.count', { count: rows.length })}</p>

      {rows.length === 0 ? (
        <div className="surface-card rounded-2xl border">
          <EmptyState
            icon="film"
            title={t('movies.empty')}
            description={t('movies.emptyDesc')}
            action={
              <button
                type="button"
                onClick={clearAll}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {t('common.clearFilters')}
              </button>
            }
          />
        </div>
      ) : view === 'grid' ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map((movie) => (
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
        <div className="surface-card divide-y divide-themed rounded-2xl border">
          {rows.map((movie) => (
            <div key={movie.id} className="flex gap-4 p-4">
              <Link to={`/filme/${movie.slug}`} className="w-16 shrink-0 sm:w-20">
                <MoviePoster movie={movie} size="sm" />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Link
                    to={`/filme/${movie.slug}`}
                    className="font-semibold text-heading hover:text-brand-600 dark:hover:text-brand-400"
                  >
                    {movie.title}
                  </Link>
                  <MovieStatusPill status={movie.status} />
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{movie.synopsis}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <RatingBadge rating={movie.rating} size="sm" />
                  <span className="inline-flex items-center gap-1">
                    <IconBase name="clock" size={13} />
                    {formatDuration(movie.durationMin)}
                  </span>
                  <span className="truncate">
                    {genresOf(movie, genres)
                      .map((g) => g.name)
                      .join(' · ')}
                  </span>
                  <span>
                    {t('movies.sessionsCount', {
                      count: sessionCountOfMovie(sessions, movie.id, now),
                    })}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
