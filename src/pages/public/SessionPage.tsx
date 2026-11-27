import { useEffect, useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { MAX_SEATS_PER_PURCHASE, useCinemaStore } from '@/stores/cinema'
import { useUiStore } from '@/stores/ui'
import { VISITOR_ID } from '@/data/mock'
import {
  halfPriceLeft,
  movieById,
  movieEndsAt,
  roomById,
  seatMap,
  seatsLeft,
  sessionById,
  sessionOccupancy,
  theaterById,
} from '@/data/query'
import { formatCurrency, formatDate, formatDuration, formatTime } from '@/lib/format'
import type { SeatCell } from '@/data/types'
import IconBase from '@/components/ui/IconBase'
import Breadcrumb from '@/components/ui/Breadcrumb'
import SeatMap from '@/components/cn/SeatMap'
import SeatLegend from '@/components/cn/SeatLegend'
import MoviePoster from '@/components/cn/MoviePoster'
import OccupancyBar from '@/components/cn/OccupancyBar'
import { AudioPill, FormatPill } from '@/components/cn/StatusPill'
import NotFoundPage from '@/pages/app/NotFoundPage'

export default function SessionPage() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const navigate = useNavigate()

  const sessions = useCinemaStore((s) => s.sessions)
  const movies = useCinemaStore((s) => s.movies)
  const rooms = useCinemaStore((s) => s.rooms)
  const theaters = useCinemaStore((s) => s.theaters)
  const tickets = useCinemaStore((s) => s.tickets)
  const selection = useCinemaStore((s) => s.selection)
  const selectionSessionId = useCinemaStore((s) => s.selectionSessionId)
  const openSelection = useCinemaStore((s) => s.openSelection)
  const toggleSeat = useCinemaStore((s) => s.toggleSeat)
  const setSeatKind = useCinemaStore((s) => s.setSeatKind)
  const clearSelection = useCinemaStore((s) => s.clearSelection)
  const buySelection = useCinemaStore((s) => s.buySelection)
  const total = useCinemaStore((s) => s.selectionTotal())

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)
  const notifyWarning = useUiStore((s) => s.notifyWarning)

  const sessionId = Number(id)
  const session = useMemo(() => sessionById(sessions, sessionId), [sessions, sessionId])
  const movie = session ? movieById(movies, session.movieId) : undefined
  const room = session ? roomById(rooms, session.roomId) : undefined
  const theater = room ? theaterById(theaters, room.theaterId) : undefined

  const grid = useMemo(
    () => (room && session ? seatMap(room, tickets, session.id) : []),
    [room, session, tickets]
  )

  useEffect(() => {
    if (session) openSelection(session.id)
  }, [session, openSelection])

  usePageTitle(movie ? t('session.pageTitle', { title: movie.title }) : undefined)

  if (!session || !movie || !room) return <NotFoundPage />

  const mine = selectionSessionId === session.id ? selection : []
  const soldHalfLeft = halfPriceLeft(room, tickets, session.id)
  const pickedHalf = mine.filter((s) => s.kind === 'meia').length
  const halfLeft = Math.max(0, soldHalfLeft - pickedHalf)
  const occupancy = sessionOccupancy(room, tickets, session.id)
  const left = seatsLeft(room, tickets, session.id)
  const endsAt = movieEndsAt(session, movies).toISOString()

  function onSeatClick(seat: SeatCell) {
    if (!session) return
    const result = toggleSeat(session.id, seat.code)
    if (result.ok) return
    if (result.error === 'limite') {
      notifyWarning(t('session.errors.limit', { count: result.limit ?? MAX_SEATS_PER_PURCHASE }))
      return
    }
    notifyError(t(`session.errors.${result.error ?? 'ocupada'}`))
  }

  function onSetKind(code: string, kind: 'inteira' | 'meia') {
    if (kind === 'meia' && halfLeft <= 0) {
      notifyWarning(t('session.errors.halfSoldOut'))
      return
    }
    setSeatKind(code, kind)
  }

  function onBuy() {
    const result = buySelection(VISITOR_ID)
    if (!result.ok) {
      notifyError(t('session.errors.noSeats'))
      return
    }
    notifySuccess(t('session.bought', { count: result.tickets.length }))
    navigate('/meus-ingressos')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: t('nav.home'), href: '/', icon: 'home' },
          { label: t('nav.movies'), href: '/filmes' },
          { label: movie.title, href: `/filme/${movie.slug}` },
          { label: formatTime(session.startsAt, lang) },
        ]}
      />

      {/* ---- Cabeçalho da sessão ---- */}
      <header className="surface-card mt-5 flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center">
        <Link to={`/filme/${movie.slug}`} className="w-16 shrink-0">
          <MoviePoster movie={movie} size="sm" />
        </Link>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-heading">{movie.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <IconBase name="calendar" size={14} />
              {formatDate(session.startsAt, lang)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <IconBase name="clock" size={14} />
              {formatTime(session.startsAt, lang)} → {formatTime(endsAt, lang)} ·{' '}
              {formatDuration(movie.durationMin)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <IconBase name="store" size={14} />
              {theater?.name} · {room.name}
            </span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <FormatPill format={session.format} />
            <AudioPill audio={session.audio} />
          </div>
        </div>

        <div className="w-full shrink-0 sm:w-48">
          <OccupancyBar value={occupancy} label={t('session.occupancy')} />
          <p className="mt-2 text-xs text-muted">{t('sessions.seatsLeft', { count: left })}</p>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        {/* ---- Mapa ---- */}
        <section className="surface-card min-w-0 rounded-2xl border p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-heading">{t('session.pickSeats')}</h2>
            <p className="text-xs text-muted">
              {t('session.maxSeats', { count: MAX_SEATS_PER_PURCHASE })}
            </p>
          </div>

          <div className="mt-6">
            <SeatMap
              rows={grid}
              selected={mine.map((s) => s.code)}
              onSeatClick={onSeatClick}
              mode="buy"
            />
          </div>

          <div className="mt-6 border-t border-themed pt-4">
            <SeatLegend />
          </div>
        </section>

        {/* ---- Resumo ---- */}
        <aside className="min-w-0">
          <div className="surface-card sticky top-24 rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-heading">{t('session.summary')}</h2>
              {mine.length > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-xs font-medium text-muted transition hover:text-error-500"
                >
                  {t('session.clear')}
                </button>
              )}
            </div>

            {mine.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-themed px-4 py-6 text-center text-sm text-muted">
                {t('session.emptySelection')}
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {mine.map((pick) => (
                  <li
                    key={pick.code}
                    className="rounded-xl border border-themed p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-semibold text-heading">
                        <IconBase name="seat" size={16} />
                        {pick.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => session && toggleSeat(session.id, pick.code)}
                        aria-label={t('common.remove')}
                        className="rounded-lg p-1 text-muted transition hover:text-error-500"
                      >
                        <IconBase name="x" size={15} />
                      </button>
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                      {(['inteira', 'meia'] as const).map((kind) => {
                        const active = pick.kind === kind
                        const price = kind === 'meia' ? session.priceHalf : session.priceFull
                        const blocked = kind === 'meia' && !active && halfLeft <= 0
                        return (
                          <button
                            key={kind}
                            type="button"
                            disabled={blocked}
                            onClick={() => onSetKind(pick.code, kind)}
                            className={`focus-ring rounded-lg border px-2 py-2 text-left text-xs transition ${
                              active
                                ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                                : blocked
                                  ? 'cursor-not-allowed border-themed text-gray-400 dark:text-gray-600'
                                  : 'border-themed text-body hover:border-brand-300'
                            }`}
                          >
                            <span className="block font-medium">{t(`ticketKind.${kind}`)}</span>
                            <span className="block font-semibold">
                              {formatCurrency(price, lang)}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* A cota de meia é a regra que mais gera briga no balcão, então
                fica visível o tempo todo, e não escondida num aviso de erro. */}
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-warning-50 p-3 text-xs text-warning-700 dark:bg-warning-500/10 dark:text-warning-400">
              <IconBase name="info" size={15} className="mt-0.5 shrink-0" />
              <p>{t('session.halfLeft', { count: halfLeft })}</p>
            </div>

            <dl className="mt-4 space-y-2 border-t border-themed pt-4 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted">{t('session.seatsChosen')}</dt>
                <dd className="font-medium text-body">{mine.length}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">{t('ticketKind.meia')}</dt>
                <dd className="font-medium text-body">{pickedHalf}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-themed pt-2">
                <dt className="font-medium text-heading">{t('common.total')}</dt>
                <dd className="text-xl font-bold text-heading">{formatCurrency(total, lang)}</dd>
              </div>
            </dl>

            <button
              type="button"
              disabled={mine.length === 0}
              onClick={onBuy}
              className="focus-ring mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IconBase name="ticket" size={16} />
              {t('session.buy')}
            </button>
            <p className="mt-2 text-center text-[11px] text-muted">{t('session.buyHint')}</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
