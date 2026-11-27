import { useTranslation } from 'react-i18next'
import Badge from '@/components/ui/Badge'
import type {
  MovieStatus,
  SessionAudio,
  SessionFormat,
  TicketChannel,
  TicketStatus,
} from '@/data/types'

type Color = 'brand' | 'success' | 'warning' | 'error' | 'gray'

const MOVIE_COLOR: Record<MovieStatus, Color> = {
  'em-cartaz': 'success',
  'em-breve': 'warning',
  encerrado: 'gray',
}

/** Chaves de tradução sem hífen: `em-cartaz` vira `emCartaz`. */
const MOVIE_KEY: Record<MovieStatus, string> = {
  'em-cartaz': 'emCartaz',
  'em-breve': 'emBreve',
  encerrado: 'encerrado',
}

const TICKET_COLOR: Record<TicketStatus, Color> = {
  valido: 'success',
  usado: 'gray',
  cancelado: 'error',
}

export function MovieStatusPill({ status }: { status: MovieStatus }) {
  const { t } = useTranslation()
  return (
    <Badge color={MOVIE_COLOR[status]} dot>
      {t(`status.movie.${MOVIE_KEY[status]}`)}
    </Badge>
  )
}

export function TicketStatusPill({ status }: { status: TicketStatus }) {
  const { t } = useTranslation()
  return (
    <Badge color={TICKET_COLOR[status]} dot>
      {t(`status.ticket.${status}`)}
    </Badge>
  )
}

/**
 * O formato é a informação que muda o preço, então ganha peso visual: IMAX e
 * VIP saem sólidos, 2D e 3D em versão suave.
 */
export function FormatPill({ format }: { format: SessionFormat }) {
  const strong = format === 'IMAX' || format === 'VIP'
  return (
    <Badge color={strong ? 'brand' : 'gray'} variant={strong ? 'solid' : 'soft'}>
      {format}
    </Badge>
  )
}

export function AudioPill({ audio }: { audio: SessionAudio }) {
  const { t } = useTranslation()
  return <Badge color="gray">{t(`audio.${audio}`)}</Badge>
}

export function ChannelPill({ channel }: { channel: TicketChannel }) {
  const { t } = useTranslation()
  return <Badge color="gray">{t(`channel.${channel}`)}</Badge>
}

export function KindPill({ kind }: { kind: 'inteira' | 'meia' }) {
  const { t } = useTranslation()
  return (
    <Badge color={kind === 'meia' ? 'warning' : 'brand'}>{t(`ticketKind.${kind}`)}</Badge>
  )
}
