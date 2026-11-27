import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCinemaStore } from '@/stores/cinema'
import {
  averageOccupancyToday,
  averageTicket,
  boxOfficeWindow,
  boxOfficeToday,
  movieById,
  movieEndsAt,
  movieRanking,
  occupancyBySlot,
  roomById,
  sessionOccupancy,
  seatsLeft,
  theaterById,
  ticketsToday,
  upcomingSessions,
} from '@/data/query'
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDayMonth,
  formatNumber,
  formatPercent,
} from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import ApexChart from '@/components/ui/ApexChart'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import KpiCard from '@/components/cn/KpiCard'
import SessionRow from '@/components/cn/SessionRow'
import OccupancyBar from '@/components/cn/OccupancyBar'
import MoviePoster from '@/components/cn/MoviePoster'

const DAYS = 7
/** Janela do gráfico: da véspera aos próximos N dias — é o que o texto promete. */
const CHART_AHEAD = 6

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle(t('dashboard.title'))

  const sessions = useCinemaStore((s) => s.sessions)
  const movies = useCinemaStore((s) => s.movies)
  const rooms = useCinemaStore((s) => s.rooms)
  const theaters = useCinemaStore((s) => s.theaters)
  const tickets = useCinemaStore((s) => s.tickets)

  // Toda a página lê o mesmo instante: KPI de hoje, gráfico e ranking têm de
  // fechar entre si.
  const now = useMemo(() => Date.now(), [])

  const series = useMemo(
    () => boxOfficeWindow(tickets, sessions, 1, CHART_AHEAD, now),
    [tickets, sessions, now]
  )
  const upcoming = useMemo(() => upcomingSessions(sessions, 6, now), [sessions, now])
  const ranking = useMemo(
    () => movieRanking(sessions, rooms, tickets, movies, DAYS, 5, now),
    [sessions, rooms, tickets, movies, now]
  )
  const slots = useMemo(
    () => occupancyBySlot(sessions, rooms, tickets, DAYS, now),
    [sessions, rooms, tickets, now]
  )

  const soldToday = ticketsToday(tickets, sessions, now).length
  const revenueToday = boxOfficeToday(tickets, sessions, now)
  const occupancy = averageOccupancyToday(sessions, rooms, tickets, now)
  const avgTicket = averageTicket(tickets, sessions, now)

  const maxRevenue = Math.max(1, ...ranking.map((r) => r.revenue))

  return (
    <div>
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title={t('dashboard.kpi.tickets')}
          value={formatNumber(soldToday, lang)}
          hint={t('dashboard.kpi.ticketsHint')}
          icon="ticket"
          accent="brand"
        />
        <KpiCard
          title={t('dashboard.kpi.occupancy')}
          value={formatPercent(occupancy, lang)}
          hint={t('dashboard.kpi.occupancyHint')}
          icon="seat"
          accent="info"
        />
        <KpiCard
          title={t('dashboard.kpi.boxOffice')}
          value={formatCurrencyCompact(revenueToday, lang)}
          hint={t('dashboard.kpi.boxOfficeHint')}
          icon="banknote"
          accent="success"
        />
        <KpiCard
          title={t('dashboard.kpi.average')}
          value={formatCurrency(avgTicket, lang)}
          hint={t('dashboard.kpi.averageHint')}
          icon="trending-up"
          accent="warning"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {/* ---- Bilheteria por dia ---- */}
        <section className="surface-card min-w-0 rounded-2xl border p-5 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-heading">{t('dashboard.chart.title')}</h2>
            <p className="text-xs text-muted">{t('dashboard.chart.window', { count: CHART_AHEAD })}</p>
          </div>
          <div className="mt-4">
            <ApexChart
              type="area"
              height={280}
              series={[
                { name: t('dashboard.chart.series'), data: series.map((p) => Math.round(p.value)) },
              ]}
              options={{
                xaxis: {
                  categories: series.map((p) => formatDayMonth(p.label, lang)),
                  labels: { rotate: 0, hideOverlappingLabels: true },
                },
                yaxis: {
                  labels: { formatter: (v: number) => formatCurrencyCompact(v, lang) },
                },
                fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0.05 } },
              }}
            />
          </div>
        </section>

        {/* ---- Ocupação por faixa de horário ---- */}
        <section className="surface-card min-w-0 rounded-2xl border p-5">
          <h2 className="text-base font-semibold text-heading">{t('dashboard.slots.title')}</h2>
          <p className="mt-1 text-xs text-muted">{t('dashboard.slots.hint')}</p>
          {slots.length ? (
            <div className="mt-4">
              <ApexChart
                type="bar"
                height={240}
                series={[
                  {
                    name: t('dashboard.slots.series'),
                    data: slots.map((s) => Math.round(s.occupancy * 100)),
                  },
                ]}
                options={{
                  xaxis: { categories: slots.map((s) => `${String(s.hour).padStart(2, '0')}h`) },
                  yaxis: { labels: { formatter: (v: number) => `${Math.round(v)}%` }, max: 100 },
                  plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } },
                }}
              />
            </div>
          ) : (
            <EmptyState icon="chart" title={t('common.noResults')} />
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {/* ---- Próximas sessões ---- */}
        <section className="surface-card min-w-0 rounded-2xl border p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-heading">{t('dashboard.upcoming.title')}</h2>
            <Link to="/app/sessoes" className="text-xs font-medium text-brand-500 hover:text-brand-600">
              {t('common.viewAll')}
            </Link>
          </div>

          {upcoming.length ? (
            <div className="mt-2">
              {upcoming.map((session) => {
                const room = roomById(rooms, session.roomId)
                return (
                  <SessionRow
                    key={session.id}
                    session={session}
                    movie={movieById(movies, session.movieId)}
                    room={room}
                    theater={room ? theaterById(theaters, room.theaterId) : undefined}
                    occupancy={room ? sessionOccupancy(room, tickets, session.id) : undefined}
                    seatsLeft={room ? seatsLeft(room, tickets, session.id) : undefined}
                    endsAt={movieEndsAt(session, movies).toISOString()}
                    to={`/app/sessoes/${session.id}`}
                    showMovie
                  />
                )
              })}
            </div>
          ) : (
            <EmptyState
              icon="calendar"
              title={t('dashboard.upcoming.empty')}
              description={t('dashboard.upcoming.emptyDesc')}
            />
          )}
        </section>

        {/* ---- Ranking de filmes ---- */}
        <section className="surface-card min-w-0 rounded-2xl border p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-heading">{t('dashboard.ranking.title')}</h2>
            <p className="text-xs text-muted">{t('dashboard.ranking.window')}</p>
          </div>

          {ranking.length ? (
            <ul className="mt-4 space-y-4">
              {ranking.map((row, i) => (
                <li key={row.movie.id} className="flex items-center gap-3">
                  <span className="w-4 shrink-0 text-sm font-bold text-muted">{i + 1}</span>
                  <div className="w-10 shrink-0">
                    <MoviePoster movie={row.movie} size="sm" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/filme/${row.movie.slug}`}
                      className="block truncate text-sm font-medium text-heading hover:text-brand-600 dark:hover:text-brand-400"
                    >
                      {row.movie.title}
                    </Link>
                    <p className="text-xs text-muted">
                      {t('common.ticketsCount', { count: row.tickets })} ·{' '}
                      {formatCurrency(row.revenue, lang)}
                    </p>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <span
                        className="block h-full rounded-full bg-brand-500"
                        style={{ width: `${(row.revenue / maxRevenue) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="w-20 shrink-0">
                    <OccupancyBar value={row.occupancy} size="sm" />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="film" title={t('dashboard.ranking.empty')} />
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link
          to="/app/sessoes"
          className="surface-card flex items-center gap-3 rounded-2xl border p-5 transition hover:shadow-theme-md"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
            <IconBase name="calendar" size={20} />
          </span>
          <div className="min-w-0">
            <p className="font-medium text-heading">{t('dashboard.shortcuts.schedule')}</p>
            <p className="truncate text-xs text-muted">{t('dashboard.shortcuts.scheduleDesc')}</p>
          </div>
        </Link>
        <Link
          to="/app/filmes"
          className="surface-card flex items-center gap-3 rounded-2xl border p-5 transition hover:shadow-theme-md"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-success-50 text-success-600 dark:bg-success-500/15">
            <IconBase name="film" size={20} />
          </span>
          <div className="min-w-0">
            <p className="font-medium text-heading">{t('dashboard.shortcuts.movies')}</p>
            <p className="truncate text-xs text-muted">{t('dashboard.shortcuts.moviesDesc')}</p>
          </div>
        </Link>
        <Link
          to="/app/vendas"
          className="surface-card flex items-center gap-3 rounded-2xl border p-5 transition hover:shadow-theme-md"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning-50 text-warning-600 dark:bg-warning-500/15">
            <IconBase name="cash-register" size={20} />
          </span>
          <div className="min-w-0">
            <p className="font-medium text-heading">{t('dashboard.shortcuts.sales')}</p>
            <p className="truncate text-xs text-muted">{t('dashboard.shortcuts.salesDesc')}</p>
          </div>
        </Link>
      </div>
    </div>
  )
}
