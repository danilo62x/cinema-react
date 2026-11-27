import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCinemaStore } from '@/stores/cinema'
import { useUiStore } from '@/stores/ui'
import { VISITOR_ID } from '@/data/mock'
import {
  customerById,
  movieById,
  roomById,
  sessionById,
  theaterById,
  ticketsByGroup,
  ticketsOfCustomer,
  ticketsRevenue,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import type { MyTicketGroup, Ticket } from '@/data/types'
import Tabs from '@/components/ui/Tabs'
import Pagination from '@/components/ui/Pagination'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import Avatar from '@/components/ui/Avatar'
import TicketCard from '@/components/cn/TicketCard'

const GROUPS: MyTicketGroup[] = ['proximos', 'usados', 'cancelados']

/**
 * Cliente fiel acumula centenas de ingressos na demonstração. Paginar mantém a
 * página leve e ainda deixa o histórico inteiro acessível.
 */
const PER_PAGE = 6

const GROUP_ICON: Record<MyTicketGroup, string> = {
  proximos: 'ticket',
  usados: 'check-circle',
  cancelados: 'ban',
}

export default function MyTicketsPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle(t('myTickets.title'))

  const tickets = useCinemaStore((s) => s.tickets)
  const sessions = useCinemaStore((s) => s.sessions)
  const movies = useCinemaStore((s) => s.movies)
  const rooms = useCinemaStore((s) => s.rooms)
  const theaters = useCinemaStore((s) => s.theaters)
  const customers = useCinemaStore((s) => s.customers)
  const cancelTicket = useCinemaStore((s) => s.cancelTicket)
  const notify = useUiStore((s) => s.notify)

  const [tab, setTab] = useState(0)
  const [page, setPage] = useState(1)
  const now = useMemo(() => Date.now(), [])

  const customer = customerById(customers, VISITOR_ID)
  const mine = useMemo(() => ticketsOfCustomer(tickets, VISITOR_ID), [tickets])

  const byGroup = useMemo(() => {
    const out = {} as Record<MyTicketGroup, Ticket[]>
    for (const group of GROUPS) out[group] = ticketsByGroup(mine, sessions, group, now)
    return out
  }, [mine, sessions, now])

  function onCancel(ticket: Ticket) {
    cancelTicket(ticket.id)
    notify(t('myTickets.canceled', { code: ticket.code }), 'warning')
  }

  const renderGroup = (group: MyTicketGroup) => {
    const list = byGroup[group]
    const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE))
    const current = Math.min(page, totalPages)
    const slice = list.slice((current - 1) * PER_PAGE, current * PER_PAGE)

    if (!list.length) {
      return (
        <EmptyState
          icon={GROUP_ICON[group]}
          title={t(`myTickets.empty.${group}`)}
          description={t('myTickets.emptyDesc')}
          action={
            <Link
              to="/filmes"
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('myTickets.browse')}
            </Link>
          }
        />
      )
    }

    return (
      <div>
        <div className="grid gap-4 lg:grid-cols-2">
          {slice.map((ticket) => {
            const session = sessionById(sessions, ticket.sessionId)
            const room = session ? roomById(rooms, session.roomId) : undefined
            return (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
                session={session}
                movie={session ? movieById(movies, session.movieId) : undefined}
                room={room}
                theater={room ? theaterById(theaters, room.theaterId) : undefined}
                onCancel={group === 'proximos' ? onCancel : undefined}
              />
            )
          })}
        </div>

        {totalPages > 1 && (
          <div className="mt-6">
            <Pagination page={current} totalPages={totalPages} onChange={setPage} />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-title-sm font-bold text-heading">{t('myTickets.title')}</h1>
          <p className="mt-1 text-sm text-muted">{t('myTickets.subtitle')}</p>
        </div>

        {customer && (
          <div className="surface-card flex items-center gap-3 rounded-2xl border p-4">
            <Avatar src={customer.avatar} name={customer.name} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-heading">{customer.name}</p>
              <p className="truncate text-xs text-muted">
                {t('myTickets.since', { date: formatDate(customer.joinedAt, lang) })}
              </p>
            </div>
            <div className="ml-4 shrink-0 border-l border-themed pl-4 text-right">
              <p className="text-xs text-muted">{t('myTickets.points')}</p>
              <p className="font-bold text-heading">{customer.points}</p>
            </div>
          </div>
        )}
      </header>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="surface-card flex items-center gap-3 rounded-2xl border p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
            <IconBase name="ticket" size={18} />
          </span>
          <div>
            <p className="text-lg font-bold text-heading">{mine.length}</p>
            <p className="text-xs text-muted">{t('myTickets.stats.total')}</p>
          </div>
        </div>
        <div className="surface-card flex items-center gap-3 rounded-2xl border p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-50 text-success-600 dark:bg-success-500/15">
            <IconBase name="calendar" size={18} />
          </span>
          <div>
            <p className="text-lg font-bold text-heading">{byGroup.proximos.length}</p>
            <p className="text-xs text-muted">{t('myTickets.stats.upcoming')}</p>
          </div>
        </div>
        <div className="surface-card flex items-center gap-3 rounded-2xl border p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-50 text-warning-600 dark:bg-warning-500/15">
            <IconBase name="banknote" size={18} />
          </span>
          <div>
            <p className="text-lg font-bold text-heading">
              {formatCurrency(ticketsRevenue(mine), lang)}
            </p>
            <p className="text-xs text-muted">{t('myTickets.stats.spent')}</p>
          </div>
        </div>
      </div>

      <div className="surface-card rounded-2xl border p-5">
        <Tabs
          value={tab}
          onChange={(next) => {
            setTab(next)
            setPage(1)
          }}
          tabs={GROUPS.map((group) => ({
            label: `${t(`myTickets.groups.${group}`)} (${byGroup[group].length})`,
            icon: GROUP_ICON[group],
            content: renderGroup(group),
          }))}
        />
      </div>
    </div>
  )
}
