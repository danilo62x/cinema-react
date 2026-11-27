import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { groupByDay, roomById, seatsLeft, theaterById } from '@/data/query'
import type { Room, Session, Theater, Ticket } from '@/data/types'
import { formatTime } from '@/lib/format'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import { AudioPill, FormatPill } from './StatusPill'

interface Props {
  /** Sessões futuras do filme, já filtradas. */
  sessions: Session[]
  rooms: Room[]
  theaters: Theater[]
  tickets: Ticket[]
  /** "Agora" resolvido pela página — o seletor nunca lê o relógio sozinho. */
  now: number
}

/**
 * Seleção de sessão como a bilheteria pensa: primeiro o dia, depois o cinema,
 * depois a sala. Agrupar por dia antes de tudo evita a lista quilométrica de
 * horários que mistura hoje com sábado.
 */
export default function SessionPicker({ sessions, rooms, theaters, tickets, now }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [dayIndex, setDayIndex] = useState(0)

  const days = useMemo(() => groupByDay(sessions), [sessions])
  const active = days[Math.min(dayIndex, Math.max(0, days.length - 1))]

  const byTheater = useMemo(() => {
    if (!active) return []
    const map = new Map<number, Session[]>()
    for (const session of active.sessions) {
      const room = roomById(rooms, session.roomId)
      if (!room) continue
      const list = map.get(room.theaterId)
      if (list) list.push(session)
      else map.set(room.theaterId, [session])
    }
    return [...map.entries()].map(([theaterId, list]) => ({
      theater: theaterById(theaters, theaterId),
      sessions: list,
    }))
  }, [active, rooms, theaters])

  if (!days.length) {
    return (
      <EmptyState
        icon="calendar"
        title={t('movie.noSessions')}
        description={t('movie.noSessionsDesc')}
      />
    )
  }

  const dayLabel = (dayMs: number) => {
    const today = new Date(now)
    today.setHours(0, 0, 0, 0)
    const diff = Math.round((dayMs - today.getTime()) / 86_400_000)
    if (diff === 0) return t('common.today')
    if (diff === 1) return t('common.tomorrow')
    return new Intl.DateTimeFormat(lang === 'pt-BR' ? 'pt-BR' : lang === 'es' ? 'es-ES' : 'en-US', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(dayMs))
  }

  return (
    <div>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {days.map((group, i) => {
          const isActive = group.day === active?.day
          return (
            <button
              key={group.day}
              type="button"
              onClick={() => setDayIndex(i)}
              className={`focus-ring shrink-0 rounded-xl border px-4 py-2.5 text-sm font-medium capitalize transition ${
                isActive
                  ? 'border-brand-500 bg-brand-500 text-white'
                  : 'border-themed text-body hover:border-brand-300 hover:text-brand-600'
              }`}
            >
              {dayLabel(group.day)}
              <span className={`ml-2 text-xs ${isActive ? 'text-white/70' : 'text-muted'}`}>
                {group.sessions.length}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-5 space-y-6">
        {byTheater.map(({ theater, sessions: list }) => (
          <section key={theater?.id ?? 'x'}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-heading">{theater?.name ?? '—'}</h3>
              <p className="text-xs text-muted">{theater?.address}</p>
            </div>

            <div className="mt-3 flex flex-wrap gap-2.5">
              {list.map((session) => {
                const room = roomById(rooms, session.roomId)
                const left = room ? seatsLeft(room, tickets, session.id) : 0
                const soldOut = left <= 0
                return (
                  <Link
                    key={session.id}
                    to={`/sessao/${session.id}`}
                    className={`surface-card min-w-[8.5rem] rounded-xl border p-3 transition ${
                      soldOut
                        ? 'pointer-events-none opacity-50'
                        : 'hover:border-brand-400 hover:shadow-theme-sm'
                    }`}
                  >
                    <p className="text-base font-bold text-heading">
                      {formatTime(session.startsAt, lang)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      <FormatPill format={session.format} />
                      <AudioPill audio={session.audio} />
                    </div>
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-muted">
                      <IconBase name="seat" size={12} />
                      {room?.name}
                    </p>
                    <p
                      className={`mt-0.5 text-[11px] font-medium ${
                        soldOut ? 'text-error-500' : 'text-muted'
                      }`}
                    >
                      {soldOut ? t('sessions.soldOut') : t('sessions.seatsLeft', { count: left })}
                    </p>
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
