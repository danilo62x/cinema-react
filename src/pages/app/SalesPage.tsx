import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ColumnDef } from '@tanstack/react-table'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCinemaStore } from '@/stores/cinema'
import { useUiStore } from '@/stores/ui'
import {
  customerById,
  movieById,
  roomById,
  salesByChannel,
  sessionById,
  ticketKindSplit,
  ticketsInRange,
  ticketsRevenue,
} from '@/data/query'
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/format'
import type { Ticket, TicketChannel, TicketStatus } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import DataTable from '@/components/ui/DataTable'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import ApexChart from '@/components/ui/ApexChart'
import IconBase from '@/components/ui/IconBase'
import Avatar from '@/components/ui/Avatar'
import KpiCard from '@/components/cn/KpiCard'
import { ChannelPill, KindPill, TicketStatusPill } from '@/components/cn/StatusPill'

const CHANNELS: TicketChannel[] = ['site', 'app', 'bilheteria', 'totem']
const STATUSES: TicketStatus[] = ['valido', 'usado', 'cancelado']
const RANGES = [1, 7, 14]

interface SaleRow {
  ticket: Ticket
  movieTitle: string
  sessionAt: string
  roomName: string
  customerName: string
  customerAvatar?: string
}

export default function SalesPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle(t('sales.title'))

  const tickets = useCinemaStore((s) => s.tickets)
  const sessions = useCinemaStore((s) => s.sessions)
  const movies = useCinemaStore((s) => s.movies)
  const rooms = useCinemaStore((s) => s.rooms)
  const customers = useCinemaStore((s) => s.customers)
  const cancelTicket = useCinemaStore((s) => s.cancelTicket)
  const markTicketUsed = useCinemaStore((s) => s.useTicket)
  const notify = useUiStore((s) => s.notify)

  const now = useMemo(() => Date.now(), [])
  const [days, setDays] = useState(7)
  const [channel, setChannel] = useState('')
  const [status, setStatus] = useState('')

  const inRange = useMemo(
    () => ticketsInRange(tickets, sessions, days, now),
    [tickets, sessions, days, now]
  )

  const filtered = useMemo(() => {
    let list = inRange
    if (channel) list = list.filter((ticket) => ticket.channel === channel)
    if (status) list = list.filter((ticket) => ticket.status === status)
    return list
  }, [inRange, channel, status])

  const rows = useMemo<SaleRow[]>(
    () =>
      filtered
        .map((ticket) => {
          const session = sessionById(sessions, ticket.sessionId)
          const room = session ? roomById(rooms, session.roomId) : undefined
          const customer = customerById(customers, ticket.customerId)
          return {
            ticket,
            movieTitle: session ? (movieById(movies, session.movieId)?.title ?? '—') : '—',
            sessionAt: session?.startsAt ?? '',
            roomName: room?.name ?? '—',
            customerName: customer?.name ?? '—',
            customerAvatar: customer?.avatar,
          }
        })
        .sort((a, b) => b.sessionAt.localeCompare(a.sessionAt)),
    [filtered, sessions, rooms, movies, customers]
  )

  const channelRows = useMemo(() => salesByChannel(inRange), [inRange])
  const split = useMemo(() => ticketKindSplit(inRange), [inRange])
  const revenue = ticketsRevenue(inRange)
  const canceled = inRange.filter((ticket) => ticket.status === 'cancelado').length

  const columns = useMemo<ColumnDef<SaleRow, any>[]>(
    () => [
      {
        id: 'customer',
        header: t('sales.columns.customer'),
        accessorFn: (row) => `${row.customerName} ${row.ticket.code}`,
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <Avatar src={row.original.customerAvatar} name={row.original.customerName} size="xs" />
            <div className="min-w-0">
              <p className="truncate font-medium text-heading">{row.original.customerName}</p>
              <p className="truncate font-mono text-[11px] text-muted">{row.original.ticket.code}</p>
            </div>
          </div>
        ),
      },
      {
        id: 'movie',
        header: t('sales.columns.session'),
        accessorFn: (row) => row.movieTitle,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-heading">{row.original.movieTitle}</p>
            <p className="truncate text-xs text-muted">
              {row.original.sessionAt ? formatDateTime(row.original.sessionAt, lang) : '—'} ·{' '}
              {row.original.roomName}
            </p>
          </div>
        ),
      },
      {
        id: 'seat',
        header: t('tickets.seat'),
        accessorFn: (row) => row.ticket.seat,
        cell: ({ row }) => <span className="font-semibold">{row.original.ticket.seat}</span>,
      },
      {
        id: 'kind',
        header: t('sales.columns.kind'),
        accessorFn: (row) => row.ticket.kind,
        cell: ({ row }) => <KindPill kind={row.original.ticket.kind} />,
      },
      {
        id: 'channel',
        header: t('sales.columns.channel'),
        accessorFn: (row) => row.ticket.channel,
        cell: ({ row }) => <ChannelPill channel={row.original.ticket.channel} />,
      },
      {
        id: 'price',
        header: t('sales.columns.price'),
        accessorFn: (row) => row.ticket.price,
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-medium">
            {formatCurrency(row.original.ticket.price, lang)}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('common.status'),
        accessorFn: (row) => row.ticket.status,
        cell: ({ row }) => <TicketStatusPill status={row.original.ticket.status} />,
      },
      {
        id: 'actions',
        header: t('common.actions'),
        enableSorting: false,
        cell: ({ row }) => {
          const ticket = row.original.ticket
          if (ticket.status !== 'valido') return <span className="text-xs text-muted">—</span>
          return (
            <div className="flex items-center gap-1">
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
            </div>
          )
        },
      },
    ],
    [t, lang, cancelTicket, markTicketUsed, notify]
  )

  return (
    <div>
      <PageHeader title={t('sales.title')} subtitle={t('sales.subtitle')} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title={t('sales.kpi.tickets')}
          value={formatNumber(inRange.length, lang)}
          hint={t('sales.kpi.ticketsHint', { count: days })}
          icon="ticket"
          accent="brand"
        />
        <KpiCard
          title={t('sales.kpi.revenue')}
          value={formatCurrency(revenue, lang)}
          hint={t('sales.kpi.revenueHint')}
          icon="banknote"
          accent="success"
        />
        <KpiCard
          title={t('sales.kpi.half')}
          value={formatNumber(split.meia, lang)}
          hint={t('sales.kpi.halfHint', { count: split.inteira })}
          icon="percent"
          accent="warning"
        />
        <KpiCard
          title={t('sales.kpi.canceled')}
          value={formatNumber(canceled, lang)}
          hint={t('sales.kpi.canceledHint')}
          icon="ban"
          accent="error"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="surface-card min-w-0 rounded-2xl border p-5">
          <h2 className="text-base font-semibold text-heading">{t('sales.channels.title')}</h2>
          <p className="mt-1 text-xs text-muted">{t('sales.channels.hint')}</p>
          {channelRows.length ? (
            <div className="mt-4">
              <ApexChart
                type="donut"
                height={260}
                series={channelRows.map((row) => row.tickets)}
                options={{
                  labels: channelRows.map((row) => t(`channel.${row.channel}`)),
                  legend: { position: 'bottom' },
                  stroke: { width: 0 },
                }}
              />
            </div>
          ) : (
            <p className="mt-6 text-center text-sm text-muted">{t('common.noResults')}</p>
          )}
        </section>

        <section className="surface-card min-w-0 rounded-2xl border p-5 xl:col-span-2">
          <h2 className="text-base font-semibold text-heading">{t('sales.channels.table')}</h2>
          <ul className="mt-4 divide-y divide-themed">
            {channelRows.map((row) => (
              <li key={row.channel} className="flex items-center justify-between gap-3 py-3">
                <ChannelPill channel={row.channel} />
                <div className="flex items-center gap-6 text-sm">
                  <span className="text-muted">
                    {t('common.ticketsCount', { count: row.tickets })}
                  </span>
                  <span className="font-semibold text-heading">
                    {formatCurrency(row.revenue, lang)}
                  </span>
                </div>
              </li>
            ))}
            {!channelRows.length && (
              <li className="py-6 text-center text-sm text-muted">{t('common.noResults')}</li>
            )}
          </ul>
        </section>
      </div>

      <div className="mt-6">
        <FilterBar>
          <FilterSelect
            value={String(days)}
            onChange={(v) => setDays(Number(v))}
            label={t('sales.range')}
          >
            {RANGES.map((value) => (
              <option key={value} value={String(value)}>
                {t('sales.rangeDays', { count: value })}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect value={channel} onChange={setChannel} label={t('sales.columns.channel')}>
            <option value="">{t('common.all')}</option>
            {CHANNELS.map((value) => (
              <option key={value} value={value}>
                {t(`channel.${value}`)}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect value={status} onChange={setStatus} label={t('common.status')}>
            <option value="">{t('common.all')}</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`status.ticket.${value}`)}
              </option>
            ))}
          </FilterSelect>
        </FilterBar>

        <DataTable columns={columns} data={rows} pageSize={10} />
      </div>
    </div>
  )
}
