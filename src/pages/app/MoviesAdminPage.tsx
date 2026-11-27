import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCinemaStore } from '@/stores/cinema'
import { useUiStore } from '@/stores/ui'
import { genresOf, searchMovies, sessionCountOfMovie } from '@/data/query'
import { formatDate, formatDuration } from '@/lib/format'
import type { Movie, MovieStatus, Rating } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import ModalBase from '@/components/ui/ModalBase'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import MoviePoster from '@/components/cn/MoviePoster'
import RatingBadge from '@/components/cn/RatingBadge'
import { MovieStatusPill } from '@/components/cn/StatusPill'

const STATUSES: MovieStatus[] = ['em-cartaz', 'em-breve', 'encerrado']
const RATINGS: Rating[] = ['L', '10', '12', '14', '16', '18']

interface FormState {
  id?: number
  title: string
  originalTitle: string
  synopsis: string
  cast: string
  director: string
  distributor: string
  durationMin: number
  rating: Rating
  genreIds: number[]
  status: MovieStatus
  releaseAt: string
  posterSeed: string
  score: number
}

/** Data de estreia no formato do `<input type="date">`. */
function toInputDate(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function toForm(movie?: Movie): FormState {
  if (!movie) {
    return {
      title: '',
      originalTitle: '',
      synopsis: '',
      cast: '',
      director: '',
      distributor: '',
      durationMin: 100,
      rating: '12',
      genreIds: [],
      status: 'em-breve',
      releaseAt: toInputDate(new Date().toISOString()),
      posterSeed: '',
      score: 0,
    }
  }
  return {
    id: movie.id,
    title: movie.title,
    originalTitle: movie.originalTitle,
    synopsis: movie.synopsis,
    cast: movie.cast.join('\n'),
    director: movie.director,
    distributor: movie.distributor,
    durationMin: movie.durationMin,
    rating: movie.rating,
    genreIds: [...movie.genreIds],
    status: movie.status,
    releaseAt: toInputDate(movie.releaseAt),
    posterSeed: movie.posterSeed,
    score: movie.score,
  }
}

export default function MoviesAdminPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle(t('moviesAdmin.title'))

  const movies = useCinemaStore((s) => s.movies)
  const sessions = useCinemaStore((s) => s.sessions)
  const genres = useCinemaStore((s) => s.genres)
  const saveMovie = useCinemaStore((s) => s.saveMovie)
  const removeMovie = useCinemaStore((s) => s.removeMovie)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notify = useUiStore((s) => s.notify)

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<FormState>(() => toForm())
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')

  const now = useMemo(() => Date.now(), [])

  const rows = useMemo(() => {
    let list = movies
    if (status) list = list.filter((m) => m.status === status)
    return searchMovies(list, search).sort(
      (a, b) => new Date(b.releaseAt).getTime() - new Date(a.releaseAt).getTime()
    )
  }, [movies, status, search])

  function openNew() {
    setForm(toForm())
    setOpen(true)
  }

  function openEdit(movie: Movie) {
    setForm(toForm(movie))
    setOpen(true)
  }

  function submit() {
    const title = form.title.trim() || t('moviesAdmin.new')
    saveMovie({
      id: form.id,
      title,
      originalTitle: form.originalTitle.trim() || title,
      synopsis: form.synopsis,
      cast: form.cast
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      director: form.director,
      distributor: form.distributor,
      durationMin: Number(form.durationMin) || 90,
      rating: form.rating,
      genreIds: form.genreIds,
      status: form.status,
      releaseAt: new Date(`${form.releaseAt}T12:00:00`).toISOString(),
      posterSeed: form.posterSeed.trim() || `poster-${title.toLowerCase()}`,
      score: Number(form.score) || 0,
    })
    setOpen(false)
    notifySuccess(t('moviesAdmin.saved'))
  }

  function remove(movie: Movie) {
    if (!window.confirm(t('moviesAdmin.confirmRemove', { title: movie.title }))) return
    removeMovie(movie.id)
    notify(t('moviesAdmin.removed'), 'warning')
  }

  const control =
    'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none focus:border-brand-300 focus-ring'
  const textarea =
    'w-full rounded-lg border border-themed bg-transparent p-3 text-sm text-body outline-none focus:border-brand-300 focus-ring'

  return (
    <div>
      <PageHeader
        title={t('moviesAdmin.title')}
        subtitle={t('moviesAdmin.subtitle')}
        action={
          <button
            type="button"
            onClick={openNew}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="plus" size={18} />
            {t('moviesAdmin.new')}
          </button>
        }
      />

      <FilterBar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={t('moviesAdmin.searchPlaceholder')}
      >
        <FilterSelect value={status} onChange={setStatus} label={t('common.status')}>
          <option value="">{t('common.all')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status.movie.${s === 'em-cartaz' ? 'emCartaz' : s === 'em-breve' ? 'emBreve' : 'encerrado'}`)}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {rows.length ? (
        <div className="surface-card overflow-hidden rounded-2xl border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[54rem] text-left text-sm">
              <thead>
                <tr className="border-b border-themed text-xs uppercase tracking-wider text-muted">
                  <th className="px-5 py-3 font-medium">{t('moviesAdmin.columns.movie')}</th>
                  <th className="px-5 py-3 font-medium">{t('moviesAdmin.columns.distributor')}</th>
                  <th className="px-5 py-3 font-medium">{t('moviesAdmin.columns.duration')}</th>
                  <th className="px-5 py-3 font-medium">{t('moviesAdmin.columns.rating')}</th>
                  <th className="px-5 py-3 font-medium">{t('moviesAdmin.columns.release')}</th>
                  <th className="px-5 py-3 font-medium">{t('moviesAdmin.columns.sessions')}</th>
                  <th className="px-5 py-3 font-medium">{t('common.status')}</th>
                  <th className="px-5 py-3 text-right font-medium">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((movie) => (
                  <tr key={movie.id} className="border-b border-themed last:border-0">
                    <td className="max-w-[22rem] px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 shrink-0">
                          <MoviePoster movie={movie} size="sm" />
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/filme/${movie.slug}`}
                            className="block truncate font-medium text-heading hover:text-brand-600 dark:hover:text-brand-400"
                          >
                            {movie.title}
                          </Link>
                          <span className="block truncate text-xs text-muted">
                            {genresOf(movie, genres)
                              .map((g) => g.name)
                              .join(' · ') || '—'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="max-w-[12rem] truncate px-5 py-3 text-body">
                      {movie.distributor || '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-body">
                      {formatDuration(movie.durationMin)}
                    </td>
                    <td className="px-5 py-3">
                      <RatingBadge rating={movie.rating} size="sm" />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-muted">
                      {formatDate(movie.releaseAt, lang)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-body">
                      {sessionCountOfMovie(sessions, movie.id, now)}
                    </td>
                    <td className="px-5 py-3">
                      <MovieStatusPill status={movie.status} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(movie)}
                          title={t('common.edit')}
                          aria-label={t('common.edit')}
                          className="rounded-lg border border-themed p-2 text-muted transition hover:text-brand-600"
                        >
                          <IconBase name="edit" size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(movie)}
                          title={t('common.remove')}
                          aria-label={t('common.remove')}
                          className="rounded-lg border border-themed p-2 text-muted transition hover:border-error-300 hover:text-error-500"
                        >
                          <IconBase name="trash" size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="surface-card rounded-2xl border">
          <EmptyState
            icon="film"
            title={t('moviesAdmin.empty')}
            description={t('moviesAdmin.emptyDesc')}
            action={
              <button
                type="button"
                onClick={openNew}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {t('moviesAdmin.new')}
              </button>
            }
          />
        </div>
      )}

      <ModalBase
        open={open}
        onClose={() => setOpen(false)}
        size="xl"
        title={form.id ? t('moviesAdmin.edit') : t('moviesAdmin.create')}
        footer={(close) => (
          <>
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={submit}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('common.save')}
            </button>
          </>
        )}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.title')}
            </label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={control}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.originalTitle')}
            </label>
            <input
              value={form.originalTitle}
              onChange={(e) => setForm({ ...form, originalTitle: e.target.value })}
              className={control}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.synopsis')}
            </label>
            <textarea
              rows={3}
              value={form.synopsis}
              onChange={(e) => setForm({ ...form, synopsis: e.target.value })}
              className={textarea}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.director')}
            </label>
            <input
              value={form.director}
              onChange={(e) => setForm({ ...form, director: e.target.value })}
              className={control}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.distributor')}
            </label>
            <input
              value={form.distributor}
              onChange={(e) => setForm({ ...form, distributor: e.target.value })}
              className={control}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.duration')}
            </label>
            <input
              type="number"
              min={40}
              max={260}
              value={form.durationMin}
              onChange={(e) => setForm({ ...form, durationMin: Number(e.target.value) })}
              className={control}
            />
            <p className="mt-1 text-xs text-muted">{t('moviesAdmin.form.durationHint')}</p>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.rating')}
            </label>
            <select
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: e.target.value as Rating })}
              className={control}
            >
              {RATINGS.map((r) => (
                <option key={r} value={r}>
                  {t(`rating.${r}`)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.release')}
            </label>
            <input
              type="date"
              value={form.releaseAt}
              onChange={(e) => setForm({ ...form, releaseAt: e.target.value })}
              className={control}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('common.status')}
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as MovieStatus })}
              className={control}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(
                    `status.movie.${s === 'em-cartaz' ? 'emCartaz' : s === 'em-breve' ? 'emBreve' : 'encerrado'}`
                  )}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.score')}
            </label>
            <input
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={form.score}
              onChange={(e) => setForm({ ...form, score: Number(e.target.value) })}
              className={control}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.poster')}
            </label>
            <input
              value={form.posterSeed}
              onChange={(e) => setForm({ ...form, posterSeed: e.target.value })}
              className={control}
              placeholder="poster-nome-do-filme"
            />
            <p className="mt-1 text-xs text-muted">{t('moviesAdmin.form.posterHint')}</p>
          </div>

          <div className="sm:col-span-2">
            <p className="mb-1.5 text-sm font-medium text-heading">
              {t('moviesAdmin.form.genres')}
            </p>
            <div className="flex flex-wrap gap-2">
              {genres.map((genre) => {
                const active = form.genreIds.includes(genre.id)
                return (
                  <button
                    key={genre.id}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        genreIds: active
                          ? form.genreIds.filter((id) => id !== genre.id)
                          : [...form.genreIds, genre.id],
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                        : 'border-themed text-body hover:text-heading'
                    }`}
                  >
                    <IconBase name={genre.icon} size={13} />
                    {genre.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('moviesAdmin.form.cast')}
            </label>
            <textarea
              rows={4}
              value={form.cast}
              onChange={(e) => setForm({ ...form, cast: e.target.value })}
              className={textarea}
            />
            <p className="mt-1 text-xs text-muted">{t('moviesAdmin.form.castHint')}</p>
          </div>
        </div>
      </ModalBase>
    </div>
  )
}
