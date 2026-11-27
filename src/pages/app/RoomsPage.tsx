import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCinemaStore } from '@/stores/cinema'
import { useUiStore } from '@/stores/ui'
import {
  halfPriceCap,
  roomCapacity,
  roomOccupancy,
  sessionsOfRoom,
  theaterById,
} from '@/data/query'
import type { Room, SessionFormat } from '@/data/types'
import PageHeader from '@/components/app/PageHeader'
import ModalBase from '@/components/ui/ModalBase'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import OccupancyBar from '@/components/cn/OccupancyBar'
import { FormatPill } from '@/components/cn/StatusPill'

const KINDS: SessionFormat[] = ['2D', '3D', 'IMAX', 'VIP']
const ROW_LABELS = 'ABCDEFGHIJKLMNOP'.split('')
const DAYS = 7

interface FormState {
  id?: number
  theaterId: number
  name: string
  kind: SessionFormat
  rowCount: number
  seatsPerRow: number
  aisleAfter: string
  cleanupMin: number
}

function toForm(room: Room | undefined, fallbackTheater: number): FormState {
  if (!room) {
    return {
      theaterId: fallbackTheater,
      name: '',
      kind: '2D',
      rowCount: 8,
      seatsPerRow: 14,
      aisleAfter: '4, 10',
      cleanupMin: 20,
    }
  }
  return {
    id: room.id,
    theaterId: room.theaterId,
    name: room.name,
    kind: room.kind,
    rowCount: room.rows.length,
    seatsPerRow: room.seatsPerRow,
    aisleAfter: room.aisleAfter.join(', '),
    cleanupMin: room.cleanupMin,
  }
}

export default function RoomsPage() {
  const { t } = useTranslation()
  usePageTitle(t('rooms.title'))

  const rooms = useCinemaStore((s) => s.rooms)
  const theaters = useCinemaStore((s) => s.theaters)
  const sessions = useCinemaStore((s) => s.sessions)
  const tickets = useCinemaStore((s) => s.tickets)
  const saveRoom = useCinemaStore((s) => s.saveRoom)

  const notifySuccess = useUiStore((s) => s.notifySuccess)

  const now = useMemo(() => Date.now(), [])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<FormState>(() => toForm(undefined, theaters[0]?.id ?? 1))

  function openNew() {
    setForm(toForm(undefined, theaters[0]?.id ?? 1))
    setOpen(true)
  }

  function openEdit(room: Room) {
    setForm(toForm(room, room.theaterId))
    setOpen(true)
  }

  /**
   * As fileiras são geradas a partir da quantidade: o gerente pensa em "dez
   * fileiras", não em `['A','B',...]`. Os corredores entram como uma lista de
   * números de assento, do jeito que a planta da sala mostra.
   */
  function submit() {
    const rowCount = Math.max(1, Math.min(ROW_LABELS.length, Number(form.rowCount) || 1))
    const aisleAfter = form.aisleAfter
      .split(',')
      .map((piece) => Number(piece.trim()))
      .filter((n) => Number.isFinite(n) && n > 0)

    saveRoom({
      id: form.id,
      theaterId: Number(form.theaterId),
      name: form.name.trim() || t('rooms.new'),
      kind: form.kind,
      rows: ROW_LABELS.slice(0, rowCount),
      seatsPerRow: Math.max(4, Number(form.seatsPerRow) || 10),
      aisleAfter,
      cleanupMin: Math.max(0, Number(form.cleanupMin) || 0),
    })
    setOpen(false)
    notifySuccess(t('rooms.saved'))
  }

  const control =
    'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none focus:border-brand-300 focus-ring'

  return (
    <div>
      <PageHeader
        title={t('rooms.title')}
        subtitle={t('rooms.subtitle')}
        action={
          <button
            type="button"
            onClick={openNew}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="plus" size={18} />
            {t('rooms.new')}
          </button>
        }
      />

      {rooms.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rooms.map((room) => {
            const capacity = roomCapacity(room)
            const occupancy = roomOccupancy(room, sessions, tickets, DAYS, now)
            const upcoming = sessionsOfRoom(sessions, room.id, true, now).length
            return (
              <article key={room.id} className="surface-card rounded-2xl border p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold text-heading">{room.name}</h2>
                    <p className="truncate text-xs text-muted">
                      {theaterById(theaters, room.theaterId)?.name ?? '—'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <FormatPill format={room.kind} />
                    <button
                      type="button"
                      onClick={() => openEdit(room)}
                      title={t('common.edit')}
                      aria-label={t('common.edit')}
                      className="rounded-lg border border-themed p-2 text-muted transition hover:text-brand-600"
                    >
                      <IconBase name="edit" size={15} />
                    </button>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-themed p-3">
                    <dt className="text-xs text-muted">{t('rooms.capacity')}</dt>
                    <dd className="mt-0.5 text-lg font-bold text-heading">{capacity}</dd>
                  </div>
                  <div className="rounded-xl border border-themed p-3">
                    <dt className="text-xs text-muted">{t('rooms.layout')}</dt>
                    <dd className="mt-0.5 text-lg font-bold text-heading">
                      {room.rows.length}×{room.seatsPerRow}
                    </dd>
                  </div>
                </dl>

                <ul className="mt-4 space-y-2 text-xs text-muted">
                  <li className="flex items-center justify-between gap-2">
                    <span>{t('rooms.aisles')}</span>
                    <span className="font-medium text-body">
                      {room.aisleAfter.length ? room.aisleAfter.join(', ') : t('common.none')}
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span>{t('rooms.cleanup')}</span>
                    <span className="font-medium text-body">
                      {t('rooms.minutes', { count: room.cleanupMin })}
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span>{t('rooms.special')}</span>
                    <span className="font-medium text-body">{room.special.length}</span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span>{t('rooms.blocked')}</span>
                    <span className="font-medium text-body">
                      {room.blocked.length ? room.blocked.join(', ') : t('common.none')}
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span>{t('rooms.halfCap')}</span>
                    <span className="font-medium text-body">{halfPriceCap(room)}</span>
                  </li>
                </ul>

                <div className="mt-4 border-t border-themed pt-4">
                  <OccupancyBar value={occupancy} label={t('rooms.occupancy', { count: DAYS })} />
                  <p className="mt-2 text-xs text-muted">
                    {t('rooms.upcoming', { count: upcoming })}
                  </p>
                </div>

                <Link
                  to="/app/sessoes"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-500 hover:text-brand-600"
                >
                  {t('rooms.seeSchedule')}
                  <IconBase name="arrow-right" size={14} />
                </Link>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="surface-card rounded-2xl border">
          <EmptyState icon="seat" title={t('rooms.empty')} description={t('rooms.emptyDesc')} />
        </div>
      )}

      <ModalBase
        open={open}
        onClose={() => setOpen(false)}
        size="lg"
        title={form.id ? t('rooms.edit') : t('rooms.create')}
        subtitle={t('rooms.formSubtitle')}
        footer={(close) => (
          <>
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={submit}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('common.save')}
            </button>
          </>
        )}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('rooms.form.name')}
            </label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={control}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('rooms.form.theater')}
            </label>
            <select
              value={form.theaterId}
              onChange={(e) => setForm({ ...form, theaterId: Number(e.target.value) })}
              className={control}
            >
              {theaters.map((theater) => (
                <option key={theater.id} value={theater.id}>
                  {theater.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('rooms.form.kind')}
            </label>
            <select
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value as SessionFormat })}
              className={control}
            >
              {KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {kind}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted">{t('rooms.form.kindHint')}</p>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('rooms.form.cleanup')}
            </label>
            <input
              type="number"
              min={0}
              max={90}
              step={5}
              value={form.cleanupMin}
              onChange={(e) => setForm({ ...form, cleanupMin: Number(e.target.value) })}
              className={control}
            />
            <p className="mt-1 text-xs text-muted">{t('rooms.form.cleanupHint')}</p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('rooms.form.rows')}
            </label>
            <input
              type="number"
              min={1}
              max={16}
              value={form.rowCount}
              onChange={(e) => setForm({ ...form, rowCount: Number(e.target.value) })}
              className={control}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('rooms.form.seatsPerRow')}
            </label>
            <input
              type="number"
              min={4}
              max={30}
              value={form.seatsPerRow}
              onChange={(e) => setForm({ ...form, seatsPerRow: Number(e.target.value) })}
              className={control}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-heading">
              {t('rooms.form.aisles')}
            </label>
            <input
              value={form.aisleAfter}
              onChange={(e) => setForm({ ...form, aisleAfter: e.target.value })}
              className={control}
              placeholder="4, 12"
            />
            <p className="mt-1 text-xs text-muted">{t('rooms.form.aislesHint')}</p>
          </div>

          <p className="sm:col-span-2 rounded-lg bg-brand-50 px-4 py-3 text-xs text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
            {t('rooms.form.preview', {
              seats: Math.max(1, Number(form.rowCount) || 1) * Math.max(4, Number(form.seatsPerRow) || 4),
            })}
          </p>
        </div>
      </ModalBase>
    </div>
  )
}
