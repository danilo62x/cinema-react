import { useTranslation } from 'react-i18next'
import { cnImage } from '@/data/mock'
import type { Combo } from '@/data/types'
import { formatCurrency } from '@/lib/format'

/** Cartão da bomboniere: foto, o que vem no combo e o desconto de balcão. */
export default function ComboCard({ combo }: { combo: Combo }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const off =
    combo.priceOriginal && combo.priceOriginal > combo.price
      ? Math.round((1 - combo.price / combo.priceOriginal) * 100)
      : 0

  return (
    <article className="surface-card flex overflow-hidden rounded-2xl border transition hover:shadow-theme-md">
      <img
        src={cnImage(combo.seed, 240, 240)}
        alt={combo.name}
        loading="lazy"
        className="h-auto w-24 shrink-0 object-cover sm:w-28"
      />
      <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
        <div className="min-w-0">
          <div className="flex items-start gap-2">
            <h3 className="min-w-0 flex-1 font-semibold text-heading">{combo.name}</h3>
            {off > 0 && (
              <span className="shrink-0 rounded-full bg-success-50 px-2 py-0.5 text-xs font-semibold text-success-700 dark:bg-success-500/15 dark:text-success-500">
                -{off}%
              </span>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-xs text-muted">{combo.description}</p>
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-bold text-heading">{formatCurrency(combo.price, lang)}</span>
          {combo.priceOriginal && combo.priceOriginal > combo.price && (
            <span className="text-xs text-muted line-through">
              {formatCurrency(combo.priceOriginal, lang)}
            </span>
          )}
          <span className="ml-auto text-[11px] text-muted">{t('combos.atCounter')}</span>
        </div>
      </div>
    </article>
  )
}
