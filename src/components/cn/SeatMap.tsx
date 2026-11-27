import { useTranslation } from 'react-i18next'
import type { SeatCell, SeatKind, SeatRow, SeatState } from '@/data/types'

/**
 * Aparência de cada estado do assento. Fica exportado porque a legenda desenha
 * os mesmos quadradinhos — legenda e mapa não podem divergir de cor.
 */
export const SEAT_STATE_CLASS: Record<SeatState | 'selecionada', string> = {
  livre:
    'border-themed bg-transparent text-muted hover:border-brand-400 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/15',
  selecionada: 'border-brand-500 bg-brand-500 text-white shadow-theme-xs',
  ocupada: 'border-transparent bg-gray-300 text-gray-500 dark:bg-gray-700 dark:text-gray-500',
  bloqueada: 'border-dashed border-gray-300 bg-transparent text-gray-300 dark:border-gray-700 dark:text-gray-700',
}

/** Anel colorido que marca o assento especial. */
export const SEAT_KIND_RING: Record<SeatKind, string> = {
  normal: '',
  pcd: 'ring-2 ring-blue-light-500 ring-offset-1',
  acompanhante: 'ring-2 ring-blue-light-200 ring-offset-1 dark:ring-blue-light-500/40',
  obeso: 'ring-2 ring-warning-400 ring-offset-1',
}

const RING_OFFSET = { ['--tw-ring-offset-color' as string]: 'var(--tx-card-bg)' }

interface Props {
  rows: SeatRow[]
  /** Assentos escolhidos agora — só no modo de compra. */
  selected?: string[]
  onSeatClick?: (seat: SeatCell) => void
  /**
   * `buy` é o site: ocupada e bloqueada não respondem ao clique.
   * `manage` é o painel: o clique liga e desliga a manutenção da poltrona.
   */
  mode?: 'buy' | 'manage'
  /** Desenha a tela do cinema acima da primeira fileira. */
  showScreen?: boolean
}

export default function SeatMap({
  rows,
  selected = [],
  onSeatClick,
  mode = 'buy',
  showScreen = true,
}: Props) {
  const { t } = useTranslation()
  const picked = new Set(selected)

  const seatDisabled = (seat: SeatCell) =>
    mode === 'buy' && (seat.state === 'ocupada' || seat.state === 'bloqueada')

  return (
    <div className="w-full">
      {showScreen && (
        <div className="mx-auto mb-7 max-w-2xl">
          {/* A tela é um trapézio achatado: dá o "para onde é a frente" sem
              precisar de rótulo em cada fileira. */}
          <div
            className="h-2.5 w-full rounded-t-full bg-gradient-to-b from-brand-400 to-brand-200 dark:from-brand-500 dark:to-brand-500/20"
            style={{ clipPath: 'polygon(6% 100%, 94% 100%, 100% 0, 0 0)' }}
          />
          <p className="mt-2 text-center text-[11px] uppercase tracking-[0.3em] text-muted">
            {t('seat.screen')}
          </p>
        </div>
      )}

      <div className="overflow-x-auto pb-2">
        <div className="mx-auto flex min-w-max flex-col items-center gap-1.5">
          {rows.map((row) => (
            <div key={row.row} className="flex items-center gap-1.5">
              <span className="w-5 shrink-0 text-right text-[11px] font-semibold text-muted">
                {row.row}
              </span>

              {row.seats.map((seat) => {
                const isPicked = picked.has(seat.code)
                const state = isPicked ? 'selecionada' : seat.state
                const disabled = seatDisabled(seat)
                return (
                  <span key={seat.code} className="flex items-center">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onSeatClick?.(seat)}
                      title={`${seat.code} · ${t(`seat.kind.${seat.kind}`)} · ${t(
                        `seat.state.${seat.state}`
                      )}`}
                      aria-label={seat.code}
                      aria-pressed={isPicked}
                      style={seat.kind === 'normal' ? undefined : RING_OFFSET}
                      className={`focus-ring flex h-7 items-center justify-center rounded-md border text-[10px] font-semibold transition ${
                        seat.kind === 'obeso' ? 'w-10' : 'w-7'
                      } ${SEAT_STATE_CLASS[state]} ${SEAT_KIND_RING[seat.kind]} ${
                        disabled ? 'cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      {seat.number}
                    </button>
                    {seat.aisleAfter && <span className="w-5 shrink-0" aria-hidden="true" />}
                  </span>
                )
              })}

              <span className="w-5 shrink-0 text-[11px] font-semibold text-muted">{row.row}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
