import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCinemaStore } from '@/stores/cinema'
import { useUiStore } from '@/stores/ui'
import {
  activeTickets,
  customerById,
  halfPriceCap,
  halfPriceLeft,
  movieById,
  movieEndsAt,
  roomById,
  roomCapacity,
  seatMap,
  seatsLeft,
  sessionById,
  sessionEndsAt,
  sessionOccupancy,
  theaterById,
  ticketKindSplit,
  ticketsOfSession,
  ticketsRevenue,
} from '@/data/query'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
  fromInputDateTime,
  toInputDateTime,
} from '@/lib/format'
import type { SeatCell, SessionAudio, SessionFormat } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import Tabs from '@/components/ui/Tabs'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import Avatar from '@/components/ui/Avatar'
import SeatMap from '@/components/cn/SeatMap'
import SeatLegend from '@/components/cn/SeatLegend'
import OccupancyBar from '@/components/cn/OccupancyBar'
import MoviePoster from '@/components/cn/MoviePoster'
import { AudioPill, ChannelPill, FormatPill, KindPill, TicketStatusPill } from '@/components/cn/StatusPill'
import NotFoundPage from './NotFoundPage'

const FORMATS: SessionFormat[] = ['2D', '3D', 'IMAX', 'VIP']
const AUDIOS: SessionAudio[] = ['dublado', 'legendado']

export default function SessionEditorPage() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  const sessions = useCinemaStore((s) => s.sessions)
  const movies = useCinemaStore((s) => s.movies)
  const rooms = useCinemaStore((s) => s.rooms)
  const theaters = useCinemaStore((s) => s.theaters)
  const tickets = useCinemaStore((s) => s.tickets)
  const customers = useCinemaStore((s) => s.customers)
  const saveSession = useCinemaStore((s) => s.saveSession)
  const toggleSeatBlock = useCinemaStore((s) => s.toggleSeatBlock)
  const cancelTicket = useCinemaStore((s) => s.cancelTicket)
  const markTicketUsed = useCinemaStore((s) => s.useTicket)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notify = useUiStore((s) => s.notify)

  const [tab, setTab] = useState(0)
  const [conflictMessage, setConflictMessage] = useState('')

  const sessionId = Number(id)
  const session = useMemo(() => sessionById(sessions, sessionId), [sessions, sessionId])
  const movie = session ? movieById(movies, session.movieId) : undefined
  const room = session ? roomById(rooms, session.roomId) : undefined
  const theater = room ? theaterById(theaters, room.theaterId) : undefined

  const [form, setForm] = useState(() => ({
    movieId: session?.movieId ?? 0,
    roomId: session?.roomId ?? 0,
    startsAt: toInputDateTime(session?.startsAt ?? new Date().toISOString()),
    format: (session?.format ?? '2D') as SessionFormat,
    audio: (session?.audio ?? 'legendado') as SessionAudio,
    priceFull: session?.priceFull ?? 34,
    priceHalf: session?.priceHalf ?? 17,
  }))

  const grid = useMemo(
    () => (room && session ? seatMap(room, tickets, session.id) : []),
    [room, session, tickets]
  )
  const sessionTickets = useMemo(
    () => (session ? ticketsOfSession(tickets, session.id) : []),
    [tickets, session]
  )

  usePageTitle(movie ? t('sessionEditor.pageTitle', { title: movie.title }) : undefined)

  if (!session || !room || !movie) return <NotFoundPage />

  const occupancy = sessionOccupancy(room, tickets, session.id)
  const capacity = roomCapacity(room)
  const sold = activeTickets(tickets, session.id).length
  const split = ticketKindSplit(sessionTickets)
  const revenue = ticketsRevenue(sessionTickets)

  function submit() {
    if (!session) return
    const result = saveSession({
      id: session.id,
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
    notifySuccess(t('sessionsAdmin.saved'))
  }

  /**
   * No painel o clique no mapa não vende: ele tira a poltrona de circulação.
   * Uma poltrona ocupada não pode ser bloqueada — o ingresso já foi vendido.
   */
  function onSeatClick(seat: SeatCell) {
    if (!room) return
    if (seat.state === 'ocupada') {
      notify(t('sessionEditor.seats.occupied', { seat: seat.code }), 'warning')
      return
    }
    toggleSeatBlock(room.id, seat.code)
    notify(
      seat.state === 'bloqueada'
        ? t('sessionEditor.seats.released', { seat: seat.code })
        : t('sessionEditor.seats.blocked', { seat: seat.code }),
      'info'
    )
  }

  const control =
    'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none focus:border-brand-300 focus-ring'

  const dataTab = (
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
          {movies.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title} ({m.durationMin} min)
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
            const next = rooms.find((r) => r.id === roomId)
            setForm({ ...form, roomId, format: next?.kind ?? form.format })
          }}
          className={control}
        >
          {theaters.map((th) => (
            <optgroup key={th.id} label={th.name}>
              {rooms
                .filter((r) => r.theaterId === th.id)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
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
        <label className="mb-1.5 block text-sm font-medium text-heading">{t('common.format')}</label>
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
          value={form.priceHalf}
          onChange={(e) => setForm({ ...form, priceHalf: Number(e.target.value) })}
          className={control}
        />
      </div>

      <div className="sm:col-span-2 rounded-xl border border-themed p-4 text-sm">
        <p className="font-medium text-heading">{t('sessionEditor.window')}</p>
        <p className="mt-1 text-muted">
          {t('sessionEditor.windowDesc', {
            start: formatTime(session.startsAt, lang),
            movie: formatTime(movieEndsAt(session, movies).toISOString(), lang),
            cleanup: room.cleanupMin,
            free: formatTime(sessionEndsAt(session, movies, rooms).toISOString(), lang),
          })}
        </p>
      </div>

      {conflictMessage && (
        <p className="sm:col-span-2 flex items-start gap-2 rounded-lg bg-error-50 px-4 py-3 text-sm text-error-600 dark:bg-error-500/15 dark:text-error-400">
          <IconBase name="alert-triangle" size={16} className="mt-0.5 shrink-0" />
          {conflictMessage}
        </p>
      )}

      <div className="sm:col-span-2">
        <button
          type="button"
          onClick={submit}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <IconBase name="check" size={16} />
          {t('common.save')}
        </button>
      </div>
    </div>
  )

  const seatsTab = (
    <div>
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-themed p-4">
          <p className="text-xs text-muted">{t('sessionEditor.stats.capacity')}</p>
          <p className="mt-1 text-xl font-bold text-heading">{capacity}</p>
        </div>
        <div className="rounded-xl border border-themed p-4">
          <p className="text-xs text-muted">{t('sessionEditor.stats.sold')}</p>
          <p className="mt-1 text-xl font-bold text-heading">{sold}</p>
        </div>
        <div className="rounded-xl border border-themed p-4">
          <p className="text-xs text-muted">{t('sessionEditor.stats.blocked')}</p>
          <p className="mt-1 text-xl font-bold text-heading">{room.blocked.length}</p>
        </div>
        <div className="rounded-xl border border-themed p-4">
          <p className="text-xs text-muted">{t('sessionEditor.stats.half')}</p>
          <p className="mt-1 text-xl font-bold text-heading">
            {halfPriceLeft(room, tickets, session.id)}
            <span className="ml-1 text-sm font-normal text-muted">/ {halfPriceCap(room)}</span>
          </p>
        </div>
      </div>

      <div className="mt-4">
        <OccupancyBar
          value={occupancy}
          label={t('session.occupancy')}
          sold={sold}
          capacity={capacity}
        />
      </div>

      <p className="mt-5 flex items-start gap-2 rounded-xl bg-blue-light-50 p-3 text-xs text-blue-light-700 dark:bg-blue-light-500/10 dark:text-blue-light-200">
        <IconBase name="info" size={15} className="mt-0.5 shrink-0" />
        {t('sessionEditor.seats.hint')}
      </p>

      <div className="mt-6">
        <SeatMap rows={grid} onSeatClick={onSeatClick} mode="manage" />
      </div>

      <div className="mt-6 border-t border-themed pt-4">
        <SeatLegend />
      </div>
    </div>
  )

  const salesTab = sessionTickets.length ? (
    <div>
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-themed p-4">
          <p className="text-xs text-muted">{t('sessionEditor.stats.revenue')}</p>
          <p className="mt-1 text-xl font-bold text-heading">{formatCurrency(revenue, lang)}</p>
        </div>
        <div className="rounded-xl border border-themed p-4">
          <p className="text-xs text-muted">{t('ticketKind.inteira')}</p>
          <p className="mt-1 text-xl font-bold text-heading">{split.inteira}</p>
        </div>
        <div className="rounded-xl border border-themed p-4">
          <p className="text-xs text-muted">{t('ticketKind.meia')}</p>
          <p className="mt-1 text-xl font-bold text-heading">{split.meia}</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead>
            <tr className="border-b border-themed text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-medium">{t('sales.columns.customer')}</th>
              <th className="px-4 py-3 font-medium">{t('tickets.seat')}</th>
              <th className="px-4 py-3 font-medium">{t('sales.columns.kind')}</th>
              <th className="px-4 py-3 font-medium">{t('sales.columns.channel')}</th>
              <th className="px-4 py-3 font-medium">{t('sales.columns.price')}</th>
              <th className="px-4 py-3 font-medium">{t('common.status')}</th>
              <th className="px-4 py-3 text-right font-medium">{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {sessionTickets.map((ticket) => {
              const customer = customerById(customers, ticket.customerId)
              return (
                <tr key={ticket.id} className="border-b border-themed last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={customer?.avatar} name={customer?.name} size="xs" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-heading">
                          {customer?.name ?? '—'}
                        </p>
                        <p className="truncate font-mono text-[11px] text-muted">{ticket.code}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold text-body">{ticket.seat}</td>
                  <td className="px-4 py-3">
                    <KindPill kind={ticket.kind} />
                  </td>
                  <td className="px-4 py-3">
                    <ChannelPill channel={ticket.channel} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-body">
                    {formatCurrency(ticket.price, lang)}
                  </td>
                  <td className="px-4 py-3">
                    <TicketStatusPill status={ticket.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {ticket.status === 'valido' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              markTicketUsed(ticket.id)
                              notify(t('sales.used', { code: ticket.code }), 'info')
                            }}
                            title={t('sales.markUsed')}
                            aria-label={t('sales.markUsed')}
                            className="rounded-lg border border-themed p-2 text-muted transition hover:text-success-600"
                          >
                            <IconBase name="check" size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              cancelTicket(ticket.id)
                              notify(t('sales.refunded', { code: ticket.code }), 'warning')
                            }}
                            title={t('sales.refund')}
                            aria-label={t('sales.refund')}
                            className="rounded-lg border border-themed p-2 text-muted transition hover:border-error-300 hover:text-error-500"
                          >
                            <IconBase name="ban" size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  ) : (
    <EmptyState
      icon="ticket"
      title={t('sessionEditor.sales.empty')}
      description={t('sessionEditor.sales.emptyDesc')}
    />
  )

  return (
    <div>
      <PageHeader
        title={movie.title}
        subtitle={t('sessionEditor.subtitle', {
          date: formatDate(session.startsAt, lang),
          time: formatTime(session.startsAt, lang),
          room: room.name,
        })}
        crumbs={[
          { label: t('appNav.dashboard'), href: '/app', icon: 'dashboard' },
          { label: t('appNav.sessions'), href: '/app/sessoes' },
          { label: formatTime(session.startsAt, lang) },
        ]}
        action={
          <Link
            to={`/sessao/${session.id}`}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            <IconBase name="external-link" size={16} />
            {t('sessionEditor.viewPublic')}
          </Link>
        }
      />

      <div className="surface-card mb-6 flex flex-wrap items-center gap-4 rounded-2xl border p-5">
        <div className="w-14 shrink-0">
          <MoviePoster movie={movie} size="sm" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-heading">{movie.title}</p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {theater?.name} · {room.name} · {formatDateTime(session.startsAt, lang)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <FormatPill format={session.format} />
            <AudioPill audio={session.audio} />
          </div>
        </div>
        <div className="w-full sm:w-56">
          <OccupancyBar value={occupancy} sold={sold} capacity={capacity} />
          <p className="mt-1.5 text-xs text-muted">
            {t('sessions.seatsLeft', { count: seatsLeft(room, tickets, session.id) })}
          </p>
        </div>
      </div>

      <div className="surface-card rounded-2xl border p-5">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { label: t('sessionEditor.tabs.data'), icon: 'file-text', content: dataTab },
            { label: t('sessionEditor.tabs.seats'), icon: 'seat', content: seatsTab },
            {
              label: `${t('sessionEditor.tabs.sales')} (${sessionTickets.length})`,
              icon: 'cash-register',
              content: salesTab,
            },
          ]}
        />
      </div>
    </div>
  )
}
