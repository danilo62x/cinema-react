import { useTranslation } from 'react-i18next'
import type { SeatKind, SeatState } from '@/data/types'
import { SEAT_KIND_RING, SEAT_STATE_CLASS } from './SeatMap'

const STATES: (SeatState | 'selecionada')[] = ['livre', 'selecionada', 'ocupada', 'bloqueada']
const KINDS: SeatKind[] = ['pcd', 'acompanhante', 'obeso']

const RING_OFFSET = { ['--tw-ring-offset-color' as string]: 'var(--tx-card-bg)' }

/** Legenda do mapa: estados à esquerda, assentos especiais à direita. */
export default function SeatLegend({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-muted">
      {STATES.map((state) => (
        <span key={state} className="inline-flex items-center gap-1.5">
          <span
            className={`h-4 w-4 shrink-0 rounded border ${SEAT_STATE_CLASS[state]}`}
            aria-hidden="true"
          />
          {t(`seat.state.${state}`)}
        </span>
      ))}

      {!compact &&
        KINDS.map((kind) => (
          <span key={kind} className="inline-flex items-center gap-1.5">
            <span
              className={`h-4 w-4 shrink-0 rounded border border-themed ${SEAT_KIND_RING[kind]}`}
              style={RING_OFFSET}
              aria-hidden="true"
            />
            {t(`seat.kind.${kind}`)}
          </span>
        ))}
    </div>
  )
}
