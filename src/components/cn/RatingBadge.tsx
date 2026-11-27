import { useTranslation } from 'react-i18next'
import type { Rating } from '@/data/types'

type Size = 'sm' | 'md' | 'lg'

/**
 * Cores da classificação indicativa brasileira: verde para livre, azul, amarelo,
 * laranja, vermelho e preto conforme a faixa etária sobe.
 */
const COLOR: Record<Rating, string> = {
  L: 'bg-success-500',
  '10': 'bg-blue-light-500',
  '12': 'bg-warning-400',
  '14': 'bg-warning-600',
  '16': 'bg-error-500',
  '18': 'bg-gray-900 dark:bg-gray-950',
}

const SIZE: Record<Size, string> = {
  sm: 'h-5 w-5 text-[10px] rounded',
  md: 'h-7 w-7 text-xs rounded-md',
  lg: 'h-10 w-10 text-base rounded-lg',
}

interface Props {
  rating: Rating
  size?: Size
  /** Mostra o texto da faixa ("14 anos") ao lado do quadrado. */
  withLabel?: boolean
}

export default function RatingBadge({ rating, size = 'md', withLabel = false }: Props) {
  const { t } = useTranslation()
  const square = (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-bold leading-none text-white ${COLOR[rating]} ${SIZE[size]}`}
      title={t(`rating.${rating}`)}
    >
      {rating}
    </span>
  )

  if (!withLabel) return square

  return (
    <span className="inline-flex items-center gap-2">
      {square}
      <span className="text-sm text-body">{t(`rating.${rating}`)}</span>
    </span>
  )
}
