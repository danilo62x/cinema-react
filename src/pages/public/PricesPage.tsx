import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { MAX_SEATS_PER_PURCHASE, useCinemaStore } from '@/stores/cinema'
import {
  HALF_PRICE_SHARE,
  formatsAvailable,
  halfPriceCap,
  priceMatrix,
  priceRows,
  roomCapacity,
} from '@/data/query'
import { formatCurrency, formatPercent } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import { FormatPill } from '@/components/cn/StatusPill'

const FAQ_KEYS = ['half', 'refund', 'child', 'combo', 'seats', 'payment'] as const

export default function PricesPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle(t('prices.title'))

  const sessions = useCinemaStore((s) => s.sessions)
  const rooms = useCinemaStore((s) => s.rooms)
  const [openFaq, setOpenFaq] = useState<string | null>('half')

  const formats = useMemo(() => formatsAvailable(sessions), [sessions])
  const rows = useMemo(() => priceRows(sessions, rooms), [sessions, rooms])
  const matrix = useMemo(() => priceMatrix(sessions), [sessions])

  const weekdayName = (weekday: number) => {
    // 2026-03-01 é um domingo: serve de âncora para nomear os dias sem
    // depender do dia em que a demonstração está sendo aberta.
    const anchor = new Date(2026, 2, 1 + weekday)
    return new Intl.DateTimeFormat(lang === 'pt-BR' ? 'pt-BR' : lang === 'es' ? 'es-ES' : 'en-US', {
      weekday: 'long',
    }).format(anchor)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 max-w-2xl">
        <h1 className="text-title-sm font-bold text-heading">{t('prices.title')}</h1>
        <p className="mt-2 text-sm text-muted">{t('prices.subtitle')}</p>
      </header>

      {/* ---- Preço por formato ---- */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((row) => (
          <article key={row.format} className="surface-card rounded-2xl border p-5">
            <FormatPill format={row.format} />
            <p className="mt-4 text-2xl font-bold text-heading">
              {formatCurrency(row.full, lang)}
            </p>
            <p className="text-sm text-muted">
              {t('prices.halfLabel', { price: formatCurrency(row.half, lang) })}
            </p>
            <dl className="mt-4 space-y-1.5 border-t border-themed pt-3 text-xs text-muted">
              <div className="flex justify-between">
                <dt>{t('prices.roomsCount')}</dt>
                <dd className="font-medium text-body">{row.rooms}</dd>
              </div>
              <div className="flex justify-between">
                <dt>{t('prices.sessionsCount')}</dt>
                <dd className="font-medium text-body">{row.sessions}</dd>
              </div>
            </dl>
          </article>
        ))}
      </section>

      {/* ---- Tabela por dia ---- */}
      <section className="surface-card mt-8 overflow-hidden rounded-2xl border">
        <div className="border-b border-themed px-5 py-4">
          <h2 className="text-lg font-semibold text-heading">{t('prices.tableTitle')}</h2>
          <p className="mt-1 text-sm text-muted">{t('prices.tableSubtitle')}</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead>
              <tr className="border-b border-themed text-xs uppercase tracking-wider text-muted">
                <th className="px-5 py-3 font-medium">{t('prices.weekday')}</th>
                {formats.map((format) => (
                  <th key={format} className="px-5 py-3 font-medium">
                    {format}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row) => (
                <tr key={row.weekday} className="border-b border-themed last:border-0">
                  <td className="whitespace-nowrap px-5 py-3 font-medium capitalize text-heading">
                    {weekdayName(row.weekday)}
                  </td>
                  {formats.map((format) => {
                    const price = row.prices[format]
                    return (
                      <td key={format} className="whitespace-nowrap px-5 py-3">
                        {price ? (
                          <>
                            <span className="font-semibold text-body">
                              {formatCurrency(price.full, lang)}
                            </span>
                            <span className="ml-2 text-xs text-muted">
                              {formatCurrency(price.half, lang)}
                            </span>
                          </>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-themed px-5 py-3 text-xs text-muted">
          {t('prices.tableNote')}
        </p>
      </section>

      {/* ---- Meia-entrada ---- */}
      <section className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="surface-card rounded-2xl border p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning-50 text-warning-600 dark:bg-warning-500/15">
            <IconBase name="percent" size={20} />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-heading">{t('prices.half.title')}</h2>
          <p className="mt-2 text-sm text-muted">
            {t('prices.half.intro', { percent: formatPercent(HALF_PRICE_SHARE, lang) })}
          </p>

          <ul className="mt-4 space-y-2.5 text-sm text-body">
            {(['student', 'senior', 'youth', 'disability', 'teacher'] as const).map((key) => (
              <li key={key} className="flex gap-2.5">
                <IconBase
                  name="check-circle"
                  size={16}
                  className="mt-0.5 shrink-0 text-success-500"
                />
                <span>{t(`prices.half.items.${key}`)}</span>
              </li>
            ))}
          </ul>

          <p className="mt-5 rounded-xl bg-brand-50 p-3 text-xs text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
            {t('prices.half.note', { count: MAX_SEATS_PER_PURCHASE })}
          </p>
        </div>

        <div className="surface-card overflow-hidden rounded-2xl border">
          <div className="border-b border-themed px-5 py-4">
            <h2 className="text-base font-semibold text-heading">{t('prices.quota.title')}</h2>
            <p className="mt-1 text-xs text-muted">{t('prices.quota.subtitle')}</p>
          </div>
          <ul className="divide-y divide-themed">
            {rooms.map((room) => (
              <li key={room.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-heading">{room.name}</p>
                  <p className="text-xs text-muted">
                    {t('prices.quota.capacity', { count: roomCapacity(room) })}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-warning-50 px-2.5 py-1 text-xs font-semibold text-warning-700 dark:bg-warning-500/15 dark:text-warning-400">
                  {t('prices.quota.seats', { count: halfPriceCap(room) })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---- FAQ ---- */}
      <section className="mt-8">
        <h2 className="text-lg font-semibold text-heading">{t('prices.faq.title')}</h2>
        <div className="surface-card mt-4 divide-y divide-themed rounded-2xl border">
          {FAQ_KEYS.map((key) => {
            const open = openFaq === key
            return (
              <div key={key}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : key)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-medium text-heading">{t(`prices.faq.${key}.q`)}</span>
                  <IconBase
                    name="chevron-down"
                    size={18}
                    className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
                  />
                </button>
                {open && (
                  <p className="px-5 pb-4 text-sm text-muted">{t(`prices.faq.${key}.a`)}</p>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-500 px-6 py-6 text-white">
        <div className="min-w-0">
          <p className="text-lg font-semibold">{t('prices.cta.title')}</p>
          <p className="mt-1 text-sm text-white/80">{t('prices.cta.subtitle')}</p>
        </div>
        <Link
          to="/filmes"
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-white px-5 text-sm font-medium text-brand-600 transition hover:bg-brand-50"
        >
          <IconBase name="ticket" size={16} />
          {t('prices.cta.button')}
        </Link>
      </div>
    </div>
  )
}
