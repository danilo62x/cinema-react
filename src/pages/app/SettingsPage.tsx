import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { MAX_SEATS_PER_PURCHASE, useCinemaStore } from '@/stores/cinema'
import { HALF_PRICE_SHARE, priceRows } from '@/data/query'
import { formatPercent } from '@/lib/format'
import { LANGUAGES } from '@/i18n'
import PageHeader from '@/components/app/PageHeader'
import Tabs from '@/components/ui/Tabs'
import SwitchToggle from '@/components/ui/SwitchToggle'
import IconBase from '@/components/ui/IconBase'
import { FormatPill } from '@/components/cn/StatusPill'

const control =
  'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none focus:border-brand-300 focus-ring'

export default function SettingsPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  usePageTitle(t('settings.title'))

  const user = useAuthStore((s) => s.user)
  const updateProfile = useAuthStore((s) => s.updateProfile)

  const darkMode = useUiStore((s) => s.darkMode)
  const setDarkMode = useUiStore((s) => s.setDarkMode)
  const openCookieBanner = useUiStore((s) => s.openCookieBanner)
  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notify = useUiStore((s) => s.notify)

  const sessions = useCinemaStore((s) => s.sessions)
  const rooms = useCinemaStore((s) => s.rooms)
  const theaters = useCinemaStore((s) => s.theaters)
  const resetSeed = useCinemaStore((s) => s.resetSeed)

  const [tab, setTab] = useState(0)
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [role, setRole] = useState(user?.role ?? '')
  const [theater, setTheater] = useState(user?.theater ?? '')
  const [phone, setPhone] = useState('(11) 3255-4180')

  const [network, setNetwork] = useState({
    name: 'Rede Sessão Cinemas Ltda.',
    document: '27.***.***/0001-14',
    address: 'Rua Barão de Itapetininga, 255 — República',
    city: 'São Paulo/SP',
    site: 'sessao.com.br',
  })

  /** Os preços padrão nascem da grade real, não de números escritos à mão. */
  const defaults = useMemo(() => priceRows(sessions, rooms), [sessions, rooms])
  const [prices, setPrices] = useState(() =>
    Object.fromEntries(defaults.map((row) => [row.format, { full: row.full, half: row.half }]))
  )

  const [rules, setRules] = useState({
    cleanupMin: 20,
    onlineFee: 2,
    allowRefund: true,
    requireDocument: true,
    autoRelease: true,
  })

  const [emailAlerts, setEmailAlerts] = useState(true)

  function saveProfile() {
    updateProfile({ name, email, role, theater })
    notifySuccess(t('settings.saved'))
  }

  const profileTab = (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.profile.name')}
        </label>
        <input value={name} onChange={(e) => setName(e.target.value)} className={control} />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.profile.email')}
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={control}
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.profile.role')}
        </label>
        <input value={role} onChange={(e) => setRole(e.target.value)} className={control} />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.profile.theater')}
        </label>
        <select value={theater} onChange={(e) => setTheater(e.target.value)} className={control}>
          {theaters.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.profile.phone')}
        </label>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} className={control} />
      </div>
      <div className="sm:col-span-2">
        <button
          type="button"
          onClick={saveProfile}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <IconBase name="check" size={16} />
          {t('common.save')}
        </button>
      </div>
    </div>
  )

  const networkTab = (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.network.name')}
        </label>
        <input
          value={network.name}
          onChange={(e) => setNetwork({ ...network, name: e.target.value })}
          className={control}
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.network.document')}
        </label>
        <input
          value={network.document}
          onChange={(e) => setNetwork({ ...network, document: e.target.value })}
          className={control}
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.network.city')}
        </label>
        <input
          value={network.city}
          onChange={(e) => setNetwork({ ...network, city: e.target.value })}
          className={control}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.network.address')}
        </label>
        <input
          value={network.address}
          onChange={(e) => setNetwork({ ...network, address: e.target.value })}
          className={control}
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.network.site')}
        </label>
        <input
          value={network.site}
          onChange={(e) => setNetwork({ ...network, site: e.target.value })}
          className={control}
        />
      </div>

      <div className="sm:col-span-2 rounded-xl border border-themed p-4">
        <p className="text-sm font-medium text-heading">{t('settings.network.units')}</p>
        <ul className="mt-3 space-y-2 text-sm">
          {theaters.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block truncate font-medium text-body">{item.name}</span>
                <span className="block truncate text-xs text-muted">{item.address}</span>
              </span>
              <span className="shrink-0 text-xs text-muted">
                {t('settings.network.roomsCount', {
                  count: rooms.filter((r) => r.theaterId === item.id).length,
                })}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="sm:col-span-2">
        <button
          type="button"
          onClick={() => notifySuccess(t('settings.saved'))}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <IconBase name="check" size={16} />
          {t('common.save')}
        </button>
      </div>
    </div>
  )

  const pricesTab = (
    <div className="space-y-5">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead>
            <tr className="border-b border-themed text-xs uppercase tracking-wider text-muted">
              <th className="px-3 py-3 font-medium">{t('common.format')}</th>
              <th className="px-3 py-3 font-medium">{t('sessionsAdmin.form.priceFull')}</th>
              <th className="px-3 py-3 font-medium">{t('sessionsAdmin.form.priceHalf')}</th>
            </tr>
          </thead>
          <tbody>
            {defaults.map((row) => (
              <tr key={row.format} className="border-b border-themed last:border-0">
                <td className="px-3 py-3">
                  <FormatPill format={row.format} />
                </td>
                <td className="px-3 py-3">
                  <input
                    type="number"
                    min={0}
                    value={prices[row.format]?.full ?? row.full}
                    onChange={(e) =>
                      setPrices({
                        ...prices,
                        [row.format]: {
                          full: Number(e.target.value),
                          half: prices[row.format]?.half ?? row.half,
                        },
                      })
                    }
                    className={`${control} max-w-32`}
                  />
                </td>
                <td className="px-3 py-3">
                  <input
                    type="number"
                    min={0}
                    value={prices[row.format]?.half ?? row.half}
                    onChange={(e) =>
                      setPrices({
                        ...prices,
                        [row.format]: {
                          full: prices[row.format]?.full ?? row.full,
                          half: Number(e.target.value),
                        },
                      })
                    }
                    className={`${control} max-w-32`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-heading">
            {t('settings.rules.cleanup')}
          </label>
          <input
            type="number"
            min={0}
            max={90}
            step={5}
            value={rules.cleanupMin}
            onChange={(e) => setRules({ ...rules, cleanupMin: Number(e.target.value) })}
            className={control}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-heading">
            {t('settings.rules.onlineFee')}
          </label>
          <input
            type="number"
            min={0}
            step={0.5}
            value={rules.onlineFee}
            onChange={(e) => setRules({ ...rules, onlineFee: Number(e.target.value) })}
            className={control}
          />
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-themed p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-heading">{t('settings.rules.halfShare')}</p>
            <p className="text-xs text-muted">
              {t('settings.rules.halfShareHint', {
                percent: formatPercent(HALF_PRICE_SHARE, lang),
              })}
            </p>
          </div>
          <span className="shrink-0 rounded-lg bg-warning-50 px-3 py-1 text-sm font-semibold text-warning-700 dark:bg-warning-500/15 dark:text-warning-400">
            {formatPercent(HALF_PRICE_SHARE, lang)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-themed pt-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-heading">{t('settings.rules.maxSeats')}</p>
            <p className="text-xs text-muted">{t('settings.rules.maxSeatsHint')}</p>
          </div>
          <span className="shrink-0 rounded-lg bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
            {MAX_SEATS_PER_PURCHASE}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {(['allowRefund', 'requireDocument', 'autoRelease'] as const).map((key) => (
          <div key={key} className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-heading">{t(`settings.rules.${key}`)}</p>
              <p className="text-xs text-muted">{t(`settings.rules.${key}Hint`)}</p>
            </div>
            <SwitchToggle
              checked={rules[key]}
              onChange={(value) => setRules({ ...rules, [key]: value })}
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => notifySuccess(t('settings.saved'))}
        className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
      >
        <IconBase name="check" size={16} />
        {t('common.save')}
      </button>
    </div>
  )

  const preferencesTab = (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-heading">{t('settings.prefs.dark')}</p>
          <p className="text-xs text-muted">{t('settings.prefs.darkHint')}</p>
        </div>
        <SwitchToggle checked={darkMode} onChange={setDarkMode} />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-themed pt-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-heading">{t('settings.prefs.emailAlerts')}</p>
          <p className="text-xs text-muted">{t('settings.prefs.emailAlertsHint')}</p>
        </div>
        <SwitchToggle checked={emailAlerts} onChange={setEmailAlerts} />
      </div>

      <div className="border-t border-themed pt-5">
        <label className="mb-1.5 block text-sm font-medium text-heading">
          {t('settings.prefs.language')}
        </label>
        <select
          value={lang}
          onChange={(e) => i18n.changeLanguage(e.target.value)}
          className={`${control} max-w-xs`}
        >
          {LANGUAGES.map((item) => (
            <option key={item.code} value={item.code}>
              {item.flag} {item.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-3 border-t border-themed pt-5">
        <button
          type="button"
          onClick={openCookieBanner}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <IconBase name="cookie" size={16} />
          {t('settings.prefs.cookies')}
        </button>
        <button
          type="button"
          onClick={() => {
            resetSeed()
            notify(t('settings.prefs.resetDone'), 'warning')
          }}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-error-300 hover:text-error-500"
        >
          <IconBase name="refresh-cw" size={16} />
          {t('settings.prefs.reset')}
        </button>
      </div>
      <p className="text-xs text-muted">{t('settings.prefs.resetHint')}</p>
    </div>
  )

  return (
    <div>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div className="surface-card rounded-2xl border p-5 sm:p-6">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { label: t('settings.tabs.profile'), icon: 'user', content: profileTab },
            { label: t('settings.tabs.network'), icon: 'store', content: networkTab },
            { label: t('settings.tabs.prices'), icon: 'banknote', content: pricesTab },
            { label: t('settings.tabs.prefs'), icon: 'settings', content: preferencesTab },
          ]}
        />
      </div>
    </div>
  )
}
