import { useTranslation } from 'react-i18next'
import { formatPercent } from '@/lib/format'

interface Props {
  /** Ocupação de 0 a 1. */
  value: number
  /** Rótulo à esquerda; sem ele a barra fica só com o número. */
  label?: string
  /** Vendidos e capacidade, exibidos como "128/220". */
  sold?: number
  capacity?: number
  size?: 'sm' | 'md'
}

/**
 * Barra de ocupação da sessão.
 *
 * A cor é a leitura rápida do gerente: verde é sessão cheia, âmbar é a que
 * ainda dá para empurrar com desconto e cinza é a que provavelmente vai rodar
 * vazia.
 */
function colorOf(value: number): string {
  if (value >= 0.75) return 'bg-success-500'
  if (value >= 0.45) return 'bg-brand-500'
  if (value >= 0.2) return 'bg-warning-500'
  return 'bg-gray-400 dark:bg-gray-600'
}

export default function OccupancyBar({ value, label, sold, capacity, size = 'md' }: Props) {
  const { i18n } = useTranslation()
  const pct = Math.max(0, Math.min(1, value))

  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2">
        {label && <span className="truncate text-xs text-muted">{label}</span>}
        <span className="ml-auto shrink-0 text-xs font-semibold text-body">
          {formatPercent(pct, i18n.language)}
          {sold !== undefined && capacity !== undefined && (
            <span className="ml-1 font-normal text-muted">
              ({sold}/{capacity})
            </span>
          )}
        </span>
      </div>
      <div
        className={`mt-1 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800 ${
          size === 'sm' ? 'h-1.5' : 'h-2'
        }`}
      >
        <span
          className={`block h-full rounded-full transition-[width] ${colorOf(pct)}`}
          style={{ width: `${pct * 100}%` }}
        />
      </div>
    </div>
  )
}
