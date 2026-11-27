import { cnImage } from '@/data/mock'
import type { Movie } from '@/data/types'
import RatingBadge from './RatingBadge'

type Size = 'sm' | 'md' | 'lg'

const WIDTH: Record<Size, number> = { sm: 200, md: 400, lg: 640 }

interface Props {
  movie: Movie
  size?: Size
  /** Selo da classificação sobre o canto do cartaz. */
  showRating?: boolean
  className?: string
}

/**
 * Cartaz em 2:3, a proporção de pôster de cinema. O `aspect` fica no elemento,
 * não na imagem, para a grade não pular enquanto o Unsplash carrega.
 */
export default function MoviePoster({ movie, size = 'md', showRating = false, className = '' }: Props) {
  const w = WIDTH[size]
  return (
    <div className={`relative aspect-[2/3] overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800 ${className}`}>
      <img
        src={cnImage(movie.posterSeed, w, Math.round(w * 1.5))}
        alt={movie.title}
        loading="lazy"
        className="h-full w-full object-cover"
      />
      {showRating && (
        <span className="absolute left-2 top-2">
          <RatingBadge rating={movie.rating} size="sm" />
        </span>
      )}
    </div>
  )
}
