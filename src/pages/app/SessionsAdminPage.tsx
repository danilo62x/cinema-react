import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCinemaStore } from '@/stores/cinema'
import { useUiStore } from '@/stores/ui'
import {
  groupByDay,
  movieById,
  movieEndsAt,
  seatsLeft,
  sessionEndsAt,
  sessionOccupancy,
  sessionsOfDay,
  startOfDay,
} from '@/data/query'
import {
  formatCurrency,
  formatDate,
  formatTime,
  fromInputDateTime,
  toInputDateTime,
} from '@/lib/format'
import type { Session, SessionAudio, SessionFormat } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import ModalBase from '@/components/ui/ModalBase'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import OccupancyBar from '@/components/cn/OccupancyBar'
import { AudioPill, FormatPill } from '@/components/cn/StatusPill'

const FORMATS: SessionFormat[] = ['2D', '3D', 'IMAX', 'VIP']
const AUDIOS: SessionAudio[] = ['dublado', 'legendado']

interface FormState {
  id?: number
  movieId: number
  roomId: number
  startsAt: string
  format: SessionFormat
  audio: SessionAudio
  priceFull: number
  priceHalf: number
}

export default function SessionsAdminPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle(t('sessionsAdmin.title'))

  const sessions = useCinemaStore((s) => s.sessions)
  const movies = useCinemaStore((s) => s.movies)
  const rooms = useCinemaStore((s) => s.rooms)
  const theaters = useCinemaStore((s) => s.theaters)
  const tickets = useCinemaStore((s) => s.tickets)
  const saveSession = useCinemaStore((s) => s.saveSession)
  const removeSession = useCinemaStore((s) => s.removeSession)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notify = useUiStore((s) => s.notify)

  const now = useMemo(() => Date.now(), [])
  const days = useMemo(() => groupByDay(sessions).map((g) => g.day), [sessions])
  const [day, setDay] = useState(() => startOfDay(now))
  const [theaterId, setTheaterId] = useState(() => theaters[0]?.id ?? 1)

  const [open, setOpen] = useState(false)
  const [conflictMessage, setConflictMessage] = useState('')
  const [form, setForm] = useState<FormState>(() => ({
    movieId: movies[0]?.id ?? 1,
    roomId: rooms[0]?.id ?? 1,
    startsAt: toInputDateTime(new Date().toISOString()),
    format: rooms[0]?.kind ?? '2D',
    audio: 'legendado',
    priceFull: 34,
    priceHalf: 17,
  }))

  const theaterRooms = useMemo(
    () => rooms.filter((r) => r.theaterId === theaterId),
    [rooms, theaterId]
  )
  const daySessions = useMemo(() => sessionsOfDay(sessions, day), [sessions, day])

  const dayLabel = (value: number) => {
    const today = startOfDay(now)
    const diff = Math.round((value - today) / 86_400_000)
    if (diff === 0) return t('common.today')
    if (diff === 1) return t('common.tomorrow')
    if (diff === -1) return t('common.yesterday')
    return formatDate(new Date(value).toISOString(), lang)
  }

  function openNew(roomId?: number, hour = 19) {
    const room = rooms.find((r) => r.id === (roomId ?? theaterRooms[0]?.id))
    const start = new Date(day)
    start.setHours(hour, 0, 0, 0)
    setConflictMessage('')
    setForm({
      movieId: movies.find((m) => m.status === 'em-cartaz')?.id ?? movies[0]?.id ?? 1,
      roomId: room?.id ?? rooms[0]?.id ?? 1,
      startsAt: toInputDateTime(start.toISOString()),
      format: room?.kind ?? '2D',
      audio: 'legendado',
      priceFull: 34,
      priceHalf: 17,
    })
    setOpen(true)
  }

  function openEdit(session: Session) {
    setConflictMessage('')
    setForm({
      id: session.id,
      movieId: session.movieId,
      roomId: session.roomId,
      startsAt: toInputDateTime(session.startsAt),
      format: session.format,
      audio: session.audio,
      priceFull: session.priceFull,
      priceHalf: session.priceHalf,
    })
    setOpen(true)
  }

  /**
   * A recusa por conflito não é um "erro genérico": ela diz com qual sessão a
   * candidata bateu e a que horas a sala vagaria, que é o que o gerente precisa
   * para escolher o próximo horário.
   */
  function submit() {
    const result = saveSession({
      id: form.id,
      movieId: Number(form.movieId),
      roomId: Number(form.roomId),
      startsAt: fromInputDateTime(form.startsAt),
      format: form.format,
      audio: form.audio,
      priceFull: Number(form.priceFull) || 0,
      priceHalf: Number(form.priceHalf) || 0,
    })

    if (!result.ok) {
      setConflictMessage(
        t('sessionsAdmin.conflict', {
          title: result.conflict.movieTitle,
          start: formatTime(result.conflict.session.startsAt, lang),
          free: formatTime(result.conflict.endsAt, lang),
        })
      )
      return
    }

    setConflictMessage('')
    setOpen(false)
    setDay(startOfDay(new Date(result.session.startsAt).getTime()))
    notifySuccess(t('sessionsAdmin.saved'))
  }

  function remove(session: Session) {
    const movie = movieById(movies, session.movieId)
    if (
      !window.confirm(
        t('sessionsAdmin.confirmRemove', {
          title: movie?.title ?? '',
          time: formatTime(session.startsAt, lang),
        })
      )
    ) {
      return
    }
    removeSession(session.id)
    notify(t('sessionsAdmin.removed'), 'warning')
  }

  const control =
    'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none focus:border-brand-300 focus-ring'

  return (
    <div>
      <PageHeader
        title={t('sessionsAdmin.title')}
        subtitle={t('sessionsAdmin.subtitle')}
        action={
          <button
            type="button"
            onClick={() => openNew()}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="plus" size={18} />
            {t('sessionsAdmin.new')}
          </button>
        }
      />

      {/* ---- Dia e cinema ---- */}
      <div className="surface-card mb-5 rounded-2xl border p-4">
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {days.map((value) => {
            const active = value === day
            const count = sessionsOfDay(sessions, value).length
            return (
              <button
                key={value}
                type="button"
                onClick={() => setDay(value)}
                className={`focus-ring shrink-0 rounded-xl border px-4 py-2 text-sm font-medium capitalize transition ${
                  active
                    ? 'border-brand-500 bg-brand-500 text-white'
                    : 'border-themed text-body hover:border-brand-300 hover:text-brand-600'
                }`}
              >
                {dayLabel(value)}
                <span className={`ml-2 text-xs ${active ? 'text-white/70' : 'text-muted'}`}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-themed pt-4">
          {theaters.map((theater) => (
            <button
              key={theater.id}
              type="button"
              onClick={() => setTheaterId(theater.id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                theater.id === theaterId
                  ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                  : 'text-muted hover:text-body'
              }`}
            >
              {theater.name}
            </button>
          ))}
          <span className="ml-auto text-xs text-muted">
            {t('sessionsAdmin.dayCount', {
              count: daySessions.filter((s) =>
                theaterRooms.some((r) => r.id === s.roomId)
              ).length,
            })}
          </span>
        </div>
      </div>

      {/* ---- Grade por sala ---- */}
      <div className="space-y-4">
        {theaterRooms.map((room) => {
          const list = daySessions.filter((s) => s.roomId === room.id)
          return (
            <section key={room.id} className="surface-card rounded-2xl border p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 font-semibold text-heading">
                    <IconBase name="seat" size={17} className="text-muted" />
                    {room.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    {t('sessionsAdmin.roomMeta', {
                      kind: room.kind,
                      rows: room.rows.length,
                      seats: room.seatsPerRow,
                      cleanup: room.cleanupMin,
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openNew(room.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-themed px-3 py-1.5 text-xs font-medium text-body transition hover:border-brand-400 hover:text-brand-600"
                >
                  <IconBase name="plus" size={14} />
                  {t('sessionsAdmin.addHere')}
                </button>
              </div>

              {list.length ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((session) => {
                    const movie = movieById(movies, session.movieId)
                    const occupancy = sessionOccupancy(room, tickets, session.id)
                    return (
                      <article
                        key={session.id}
                        className="rounded-xl border border-themed p-4 transition hover:border-brand-300"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-lg font-bold text-heading">
                              {formatTime(session.startsAt, lang)}
                            </p>
                            <p className="text-[11px] text-muted">
                              {t('sessionsAdmin.endsAt', {
                                movie: formatTime(
                                  movieEndsAt(session, movies).toISOString(),
                                  lang
                                ),
                                free: formatTime(
                                  sessionEndsAt(session, movies, rooms).toISOString(),
                                  lang
                                ),
                              })}
                            </p>
                          </div>
                          <div className="flex shrink-0 gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(session)}
                              title={t('common.edit')}
                              aria-label={t('common.edit')}
                              className="rounded-lg border border-themed p-1.5 text-muted transition hover:text-brand-600"
                            >
                              <IconBase name="edit" size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(session)}
                              title={t('common.remove')}
                              aria-label={t('common.remove')}
                              className="rounded-lg border border-themed p-1.5 text-muted transition hover:border-error-300 hover:text-error-500"
                            >
                              <IconBase name="trash" size={14} />
                            </button>
                          </div>
                        </div>

                        <Link
                          to={`/app/sessoes/${session.id}`}
                          className="mt-2 block truncate text-sm font-medium text-heading hover:text-brand-600 dark:hover:text-brand-400"
                        >
                          {movie?.title ?? '—'}
                        </Link>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <FormatPill format={session.format} />
                          <AudioPill audio={session.audio} />
                          <span className="text-xs font-medium text-body">
                            {formatCurrency(session.priceFull, lang)}
                          </span>
                          <span className="text-xs text-muted">
                            / {formatCurrency(session.priceHalf, lang)}
                          </span>
                        </div>

                        <div className="mt-3">
                          <OccupancyBar
                            value={occupancy}
                            size="sm"
                            label={t('sessions.seatsLeft', {
                              count: seatsLeft(room, tickets, session.id),
                            })}
                          />
                        </div>
                      </article>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-4 rounded-xl border border-dashed border-themed px-4 py-6 text-center text-sm text-muted">
                  {t('sessionsAdmin.emptyRoom')}
                </p>
              )}
            </section>
          )
        })}

        {theaterRooms.length === 0 && (
          <div className="surface-card rounded-2xl border">
            <EmptyState icon="seat" title={t('sessionsAdmin.noRooms')} />
          </div>
        )}
      </div>

      <ModalBase
        open={open}
        onClose={() => setOpen(false)}
        size="lg"
        title={form.id ? t('sessionsAdmin.edit') : t('sessionsAdmin.create')}
        subtitle={t('sessionsAdmin.formSubtitle')}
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
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('sessionsAdmin.form.movie')}
            </label>
            <select
              value={form.movieId}
              onChange={(e) => setForm({ ...form, movieId: Number(e.target.value) })}
              className={control}
            >
              {movies
                .filter((m) => m.status !== 'encerrado')
                .map((movie) => (
                  <option key={movie.id} value={movie.id}>
                    {movie.title} ({movie.durationMin} min)
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('sessionsAdmin.form.room')}
            </label>
            <select
              value={form.roomId}
              onChange={(e) => {
                const roomId = Number(e.target.value)
                const room = rooms.find((r) => r.id === roomId)
                setForm({ ...form, roomId, format: room?.kind ?? form.format })
              }}
              className={control}
            >
              {theaters.map((theater) => (
                <optgroup key={theater.id} label={theater.name}>
                  {rooms
                    .filter((r) => r.theaterId === theater.id)
                    .map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('sessionsAdmin.form.startsAt')}
            </label>
            <input
              type="datetime-local"
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              className={control}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('common.format')}
            </label>
            <select
              value={form.format}
              onChange={(e) => setForm({ ...form, format: e.target.value as SessionFormat })}
              className={control}
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('sessionsAdmin.form.audio')}
            </label>
            <select
              value={form.audio}
              onChange={(e) => setForm({ ...form, audio: e.target.value as SessionAudio })}
              className={control}
            >
              {AUDIOS.map((a) => (
                <option key={a} value={a}>
                  {t(`audio.${a}`)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('sessionsAdmin.form.priceFull')}
            </label>
            <input
              type="number"
              min={0}
              step={1}
              value={form.priceFull}
              onChange={(e) => setForm({ ...form, priceFull: Number(e.target.value) })}
              className={control}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('sessionsAdmin.form.priceHalf')}
            </label>
            <input
              type="number"
              min={0}
              step={1}
              value={form.priceHalf}
              onChange={(e) => setForm({ ...form, priceHalf: Number(e.target.value) })}
              className={control}
            />
          </div>

          {conflictMessage && (
            <p className="sm:col-span-2 flex items-start gap-2 rounded-lg bg-error-50 px-4 py-3 text-sm text-error-600 dark:bg-error-500/15 dark:text-error-400">
              <IconBase name="alert-triangle" size={16} className="mt-0.5 shrink-0" />
              {conflictMessage}
            </p>
          )}
        </div>
      </ModalBase>
    </div>
  )
}
