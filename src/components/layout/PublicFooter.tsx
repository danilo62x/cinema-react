import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { useCinemaStore } from '@/stores/cinema'

export default function PublicFooter() {
  const { t } = useTranslation()
  const theaters = useCinemaStore((s) => s.theaters)
  const year = new Date().getFullYear()

  return (
    <footer className="surface-card border-t border-themed">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr_1fr]">
          <div className="max-w-sm">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">
                <IconBase name="film" size={18} />
              </span>
              <span className="text-lg font-bold text-heading">{t('brand')}</span>
            </Link>
            <p className="mt-4 text-sm text-muted">{t('footer.tagline')}</p>
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-heading">{t('footer.theaters')}</h3>
            <ul className="mt-3 space-y-3 text-sm">
              {theaters.map((theater) => (
                <li key={theater.id}>
                  <span className="block font-medium text-body">{theater.name}</span>
                  <span className="block text-xs text-muted">{theater.address}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-heading">{t('footer.links')}</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/filmes" className="text-muted transition hover:text-brand-600">
                  {t('nav.movies')}
                </Link>
              </li>
              <li>
                <Link to="/precos" className="text-muted transition hover:text-brand-600">
                  {t('nav.prices')}
                </Link>
              </li>
              <li>
                <Link to="/meus-ingressos" className="text-muted transition hover:text-brand-600">
                  {t('nav.myTickets')}
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-muted transition hover:text-brand-600">
                  {t('nav.dashboard')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row">
          <p className="text-xs text-muted">
            © {year} {t('brand')}. {t('footer.rights')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted">
            <Link to="/precos" className="hover:text-brand-500">
              {t('footer.priceTable')}
            </Link>
            <a href="#" className="hover:text-brand-500">
              {t('footer.privacy')}
            </a>
            <a href="#" className="hover:text-brand-500">
              {t('footer.terms')}
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
