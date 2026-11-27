// ===== Sessão — Cinema: domínio =====

export type MovieStatus = 'em-cartaz' | 'em-breve' | 'encerrado'

/** Classificação indicativa brasileira. */
export type Rating = 'L' | '10' | '12' | '14' | '16' | '18'

export type SessionFormat = '2D' | '3D' | 'IMAX' | 'VIP'
export type SessionAudio = 'dublado' | 'legendado'

/**
 * Tipo do assento. `acompanhante` é o lugar ao lado do PCD, que a bilheteria
 * segura enquanto o PCD não é vendido.
 */
export type SeatKind = 'normal' | 'pcd' | 'acompanhante' | 'obeso'

export type SeatState = 'livre' | 'ocupada' | 'bloqueada'

export type TicketKind = 'inteira' | 'meia'
export type TicketStatus = 'valido' | 'usado' | 'cancelado'
export type TicketChannel = 'site' | 'app' | 'bilheteria' | 'totem'

export interface Genre {
  id: number
  slug: string
  name: string
  /** Nome de um ícone do IconBase. */
  icon: string
  /** Cor de destaque em hexadecimal. */
  color: string
}

export interface Movie {
  id: number
  slug: string
  title: string
  /** Título original, exibido abaixo do nacional quando difere. */
  originalTitle: string
  synopsis: string
  cast: string[]
  director: string
  distributor: string
  durationMin: number
  rating: Rating
  genreIds: number[]
  status: MovieStatus
  /** Data de estreia no circuito. */
  releaseAt: string
  /** Sementes das imagens (helper determinístico de imagem). */
  posterSeed: string
  backdropSeed: string
  /** Nota da crítica, de 0 a 10. */
  score: number
}

/** Unidade da rede. Uma sala pertence a um cinema. */
export interface Theater {
  id: number
  slug: string
  name: string
  city: string
  address: string
}

export interface Room {
  id: number
  theaterId: number
  name: string
  kind: SessionFormat
  /** Rótulos das fileiras, da tela para o fundo: ['A', 'B', ...]. */
  rows: string[]
  seatsPerRow: number
  /** Assentos após os quais entra o corredor (ex.: [4, 12]). */
  aisleAfter: number[]
  /** Assentos especiais, por código ('F3', 'F4'). */
  special: { seat: string; kind: SeatKind }[]
  /** Assentos fora de uso (manutenção) — não entram na capacidade. */
  blocked: string[]
  /** Minutos de limpeza entre uma sessão e a próxima na mesma sala. */
  cleanupMin: number
}

export interface Session {
  id: number
  movieId: number
  roomId: number
  startsAt: string
  format: SessionFormat
  audio: SessionAudio
  priceFull: number
  priceHalf: number
}

export interface Ticket {
  id: number
  /** Código de retirada, ex.: "SSA-4K7P". */
  code: string
  sessionId: number
  /** Código do assento, ex.: "F7". */
  seat: string
  kind: TicketKind
  price: number
  customerId: number
  channel: TicketChannel
  status: TicketStatus
  boughtAt: string
}

export interface Customer {
  id: number
  name: string
  email: string
  avatar: string
  /** CPF mascarado. */
  document: string
  joinedAt: string
  /** Pontos do programa de fidelidade. */
  points: number
}

/** Combo da bomboniere exibido no site público. */
export interface Combo {
  id: number
  name: string
  description: string
  price: number
  priceOriginal: number | null
  seed: string
}

/** Ponto de uma série temporal (gráfico de bilheteria por dia). */
export interface SeriesPoint {
  label: string
  value: number
}

/** Um assento já resolvido para desenhar o mapa. */
export interface SeatCell {
  /** Código do assento, ex.: "F7". */
  code: string
  row: string
  number: number
  kind: SeatKind
  state: SeatState
  /** Verdadeiro quando o corredor começa depois deste assento. */
  aisleAfter: boolean
}

/** Uma fileira já resolvida do mapa de poltronas. */
export interface SeatRow {
  row: string
  seats: SeatCell[]
}

/** Motivo pelo qual um assento não pôde ser selecionado. */
export type SeatError = 'ocupada' | 'bloqueada' | 'limite' | 'sem-meia'

export interface SeatSelectResult {
  ok: boolean
  error?: SeatError
  /** Limite de assentos por compra quando o erro é `limite`. */
  limit?: number
}

/** Conflito de grade: a sessão candidata bate com uma já existente na sala. */
export interface SessionConflict {
  session: Session
  movieTitle: string
  /** Fim da sessão que já existia, com limpeza incluída. */
  endsAt: string
}

/** Agrupamento de "Meus ingressos". */
export type MyTicketGroup = 'proximos' | 'usados' | 'cancelados'
