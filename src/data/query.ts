import type {
  Combo,
  Customer,
  Genre,
  Movie,
  MyTicketGroup,
  Room,
  SeatCell,
  SeatKind,
  SeatRow,
  SeriesPoint,
  Session,
  SessionConflict,
  SessionFormat,
  Theater,
  Ticket,
  TicketChannel,
} from './types'

const minutes = (n: number) => n * 60_000
const DAY = 86_400_000

// ---- Lookups ------------------------------------------------------------

export const movieById = (list: Movie[], id: number) => list.find((m) => m.id === id)
export const movieBySlug = (list: Movie[], slug: string) => list.find((m) => m.slug === slug)
export const roomById = (list: Room[], id: number) => list.find((r) => r.id === id)
export const theaterById = (list: Theater[], id: number) => list.find((t) => t.id === id)
export const sessionById = (list: Session[], id: number) => list.find((s) => s.id === id)
export const customerById = (list: Customer[], id: number) => list.find((c) => c.id === id)
export const genreById = (list: Genre[], id: number) => list.find((g) => g.id === id)
export const comboById = (list: Combo[], id: number) => list.find((c) => c.id === id)

/** O cinema a que a sessão pertence, seguindo sala → cinema. */
export function theaterOfSession(
  session: Session,
  rooms: Room[],
  theaters: Theater[]
): Theater | undefined {
  const room = roomById(rooms, session.roomId)
  return room ? theaterById(theaters, room.theaterId) : undefined
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

// ---- Capacidade e mapa de poltronas -------------------------------------

/** Todos os códigos de assento da sala, na ordem da grade. */
export function roomSeatCodes(room: Room): string[] {
  const out: string[] = []
  for (const row of room.rows) {
    for (let n = 1; n <= room.seatsPerRow; n++) out.push(`${row}${n}`)
  }
  return out
}

/**
 * Assentos que a bilheteria pode vender: a grade inteira menos os bloqueados
 * por manutenção. É esta a base da ocupação — contar a grade cheia inflaria a
 * capacidade de uma sala com poltrona quebrada.
 */
export function usableSeats(room: Room): string[] {
  return roomSeatCodes(room).filter((code) => !room.blocked.includes(code))
}

export function roomCapacity(room: Room): number {
  return usableSeats(room).length
}

export function seatKindOf(room: Room, code: string): SeatKind {
  return room.special.find((s) => s.seat === code)?.kind ?? 'normal'
}

/** Ingressos que ainda ocupam lugar: cancelado devolve a poltrona. */
export function activeTickets(tickets: Ticket[], sessionId: number): Ticket[] {
  return tickets.filter((t) => t.sessionId === sessionId && t.status !== 'cancelado')
}

export function ticketsOfSession(tickets: Ticket[], sessionId: number): Ticket[] {
  return tickets.filter((t) => t.sessionId === sessionId)
}

/**
 * Monta a grade da sala para uma sessão, cruzando os assentos bloqueados, os
 * especiais e os ingressos já vendidos. É a fonte única do mapa de poltronas —
 * o do site público e o do painel do gerente leem daqui.
 */
export function seatMap(room: Room, tickets: Ticket[], sessionId: number): SeatRow[] {
  const taken = new Set(activeTickets(tickets, sessionId).map((t) => t.seat))

  return room.rows.map((row) => {
    const seats: SeatCell[] = []
    for (let n = 1; n <= room.seatsPerRow; n++) {
      const code = `${row}${n}`
      seats.push({
        code,
        row,
        number: n,
        kind: seatKindOf(room, code),
        state: room.blocked.includes(code) ? 'bloqueada' : taken.has(code) ? 'ocupada' : 'livre',
        aisleAfter: room.aisleAfter.includes(n),
      })
    }
    return { row, seats }
  })
}

/** Ocupação da sessão, de 0 a 1, sobre os assentos utilizáveis. */
export function sessionOccupancy(room: Room, tickets: Ticket[], sessionId: number): number {
  const cap = roomCapacity(room)
  return cap === 0 ? 0 : activeTickets(tickets, sessionId).length / cap
}

export function seatsLeft(room: Room, tickets: Ticket[], sessionId: number): number {
  return roomCapacity(room) - activeTickets(tickets, sessionId).length
}

/**
 * Meias-entradas ainda disponíveis na sessão.
 *
 * A lei limita a meia a 40% dos assentos, e o balcão precisa saber quantas
 * sobraram antes de vender — por isso o número aparece no mapa, não só no
 * fechamento do caixa.
 */
export function halfPriceLeft(room: Room, tickets: Ticket[], sessionId: number): number {
  const cap = Math.floor(roomCapacity(room) * 0.4)
  const sold = activeTickets(tickets, sessionId).filter((t) => t.kind === 'meia').length
  return Math.max(0, cap - sold)
}

/** Teto legal de meias-entradas da sala (40% da capacidade). */
export function halfPriceCap(room: Room): number {
  return Math.floor(roomCapacity(room) * 0.4)
}

// ---- Grade: fim de sessão e conflito ------------------------------------

/**
 * Quando a sala volta a ficar livre: início + duração do filme + limpeza.
 *
 * A limpeza entra aqui de propósito. Sem ela a grade aceita a próxima sessão
 * colada no crédito final do filme anterior, que é justamente o erro que o
 * gerente comete montando a semana no olho.
 */
export function sessionEndsAt(session: Session, movies: Movie[], rooms: Room[]): Date {
  const movie = movieById(movies, session.movieId)
  const room = roomById(rooms, session.roomId)
  const dur = (movie?.durationMin ?? 0) + (room?.cleanupMin ?? 0)
  return new Date(new Date(session.startsAt).getTime() + minutes(dur))
}

/** Quando o filme termina, sem contar a limpeza — é o que o site mostra. */
export function movieEndsAt(session: Session, movies: Movie[]): Date {
  const movie = movieById(movies, session.movieId)
  return new Date(new Date(session.startsAt).getTime() + minutes(movie?.durationMin ?? 0))
}

/**
 * Procura na sala uma sessão cujo intervalo cruze o da candidata.
 *
 * `ignoreId` existe para a edição: ao salvar a sessão 42 ela não pode conflitar
 * consigo mesma. Devolve a sessão que bateu já com o título do filme e o
 * horário em que a sala vagaria — é o que a mensagem de erro precisa dizer.
 */
export function findConflict(
  candidate: Pick<Session, 'roomId' | 'startsAt' | 'movieId'>,
  sessions: Session[],
  movies: Movie[],
  rooms: Room[],
  ignoreId?: number
): SessionConflict | null {
  const room = roomById(rooms, candidate.roomId)
  const movie = movieById(movies, candidate.movieId)
  if (!room || !movie) return null

  const start = new Date(candidate.startsAt).getTime()
  if (Number.isNaN(start)) return null
  const end = start + minutes(movie.durationMin + room.cleanupMin)

  for (const other of sessions) {
    if (other.roomId !== candidate.roomId) continue
    if (ignoreId !== undefined && other.id === ignoreId) continue

    const otherStart = new Date(other.startsAt).getTime()
    const otherEnd = sessionEndsAt(other, movies, rooms).getTime()
    // Intervalos semiabertos: encostar o início no fim exato é permitido.
    if (start < otherEnd && otherStart < end) {
      return {
        session: other,
        movieTitle: movieById(movies, other.movieId)?.title ?? '',
        endsAt: new Date(otherEnd).toISOString(),
      }
    }
  }
  return null
}

// ---- Listagens do site público ------------------------------------------

export function nowPlaying(movies: Movie[]): Movie[] {
  return movies.filter((m) => m.status === 'em-cartaz')
}

export function comingSoon(movies: Movie[]): Movie[] {
  return movies
    .filter((m) => m.status === 'em-breve')
    .sort((a, b) => new Date(a.releaseAt).getTime() - new Date(b.releaseAt).getTime())
}

/** Meia-noite do dia informado, para agrupar a grade. */
export function startOfDay(value: number | Date): number {
  const x = new Date(value)
  x.setHours(0, 0, 0, 0)
  return x.getTime()
}

/** Sessões de um filme; por padrão só as que ainda não começaram. */
export function sessionsOfMovie(
  sessions: Session[],
  movieId: number,
  fromNow = true,
  now = Date.now()
): Session[] {
  return sessions
    .filter((s) => s.movieId === movieId && (!fromNow || new Date(s.startsAt).getTime() > now))
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
}

export interface DayGroup {
  /** Meia-noite do dia, em ms. */
  day: number
  sessions: Session[]
}

export function groupByDay(sessions: Session[]): DayGroup[] {
  const map = new Map<number, Session[]>()
  for (const s of sessions) {
    const key = startOfDay(new Date(s.startsAt))
    const list = map.get(key)
    if (list) list.push(s)
    else map.set(key, [s])
  }
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([day, list]) => ({
      day,
      sessions: list.sort(
        (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
      ),
    }))
}

/** Sessões de um dia inteiro, opcionalmente filtradas por sala. */
export function sessionsOfDay(sessions: Session[], dayMs: number, roomId?: number): Session[] {
  const from = startOfDay(dayMs)
  const to = from + DAY
  return sessions
    .filter((s) => {
      const t = new Date(s.startsAt).getTime()
      if (t < from || t >= to) return false
      return roomId === undefined || s.roomId === roomId
    })
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
}

/** Os próximos N horários a partir de agora, para o painel. */
export function upcomingSessions(sessions: Session[], limit = 6, now = Date.now()): Session[] {
  return sessions
    .filter((s) => new Date(s.startsAt).getTime() > now)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, limit)
}

/** Filme em destaque na home: a melhor nota entre os que estão em cartaz. */
export function featuredMovie(movies: Movie[]): Movie | undefined {
  return [...nowPlaying(movies)].sort((a, b) => b.score - a.score)[0]
}

/** Filmes parecidos: mesmo gênero, sem repetir o próprio. */
export function similarMovies(movies: Movie[], movie: Movie, limit = 4): Movie[] {
  return movies
    .filter((m) => m.id !== movie.id && m.status !== 'encerrado')
    .map((m) => ({ m, shared: m.genreIds.filter((g) => movie.genreIds.includes(g)).length }))
    .sort((a, b) => b.shared - a.shared || b.m.score - a.m.score)
    .slice(0, limit)
    .map((x) => x.m)
}

export type MovieSort = 'estreia' | 'nota' | 'titulo' | 'duracao'

export function sortMovies(movies: Movie[], sort: MovieSort): Movie[] {
  const out = [...movies]
  switch (sort) {
    case 'nota':
      return out.sort((a, b) => b.score - a.score)
    case 'titulo':
      return out.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
    case 'duracao':
      return out.sort((a, b) => a.durationMin - b.durationMin)
    case 'estreia':
    default:
      return out.sort((a, b) => new Date(b.releaseAt).getTime() - new Date(a.releaseAt).getTime())
  }
}

export function searchMovies(movies: Movie[], term: string): Movie[] {
  const q = term.trim().toLowerCase()
  if (!q) return movies
  return movies.filter(
    (m) =>
      m.title.toLowerCase().includes(q) ||
      m.originalTitle.toLowerCase().includes(q) ||
      m.director.toLowerCase().includes(q) ||
      m.cast.some((c) => c.toLowerCase().includes(q))
  )
}

// ---- Ingressos ----------------------------------------------------------

export function ticketsOfCustomer(tickets: Ticket[], customerId: number): Ticket[] {
  return tickets
    .filter((t) => t.customerId === customerId)
    .sort((a, b) => new Date(b.boughtAt).getTime() - new Date(a.boughtAt).getTime())
}

/** "Próximo" é o ingresso válido de uma sessão que ainda não começou. */
export function ticketGroupOf(
  ticket: Ticket,
  sessions: Session[],
  now = Date.now()
): MyTicketGroup {
  if (ticket.status === 'cancelado') return 'cancelados'
  const session = sessionById(sessions, ticket.sessionId)
  if (!session) return 'usados'
  return new Date(session.startsAt).getTime() > now ? 'proximos' : 'usados'
}

export function ticketsByGroup(
  tickets: Ticket[],
  sessions: Session[],
  group: MyTicketGroup,
  now = Date.now()
): Ticket[] {
  return tickets.filter((t) => ticketGroupOf(t, sessions, now) === group)
}

// ---- Números do painel --------------------------------------------------

/** Ingressos válidos de hoje, pela data da sessão (não a da compra). */
export function ticketsToday(tickets: Ticket[], sessions: Session[], now = Date.now()): Ticket[] {
  const from = startOfDay(now)
  const to = from + DAY
  return tickets.filter((t) => {
    if (t.status === 'cancelado') return false
    const s = sessionById(sessions, t.sessionId)
    if (!s) return false
    const at = new Date(s.startsAt).getTime()
    return at >= from && at < to
  })
}

export function boxOfficeToday(tickets: Ticket[], sessions: Session[], now = Date.now()): number {
  return ticketsToday(tickets, sessions, now).reduce((sum, t) => sum + t.price, 0)
}

/** Ticket médio do dia — a meia-entrada puxa este número para baixo. */
export function averageTicket(tickets: Ticket[], sessions: Session[], now = Date.now()): number {
  const list = ticketsToday(tickets, sessions, now)
  return list.length === 0 ? 0 : list.reduce((sum, t) => sum + t.price, 0) / list.length
}

/** Ocupação média de hoje, ponderada pela capacidade das salas. */
export function averageOccupancyToday(
  sessions: Session[],
  rooms: Room[],
  tickets: Ticket[],
  now = Date.now()
): number {
  const list = sessionsOfDay(sessions, now)
  let sold = 0
  let cap = 0
  for (const s of list) {
    const room = roomById(rooms, s.roomId)
    if (!room) continue
    sold += activeTickets(tickets, s.id).length
    cap += roomCapacity(room)
  }
  return cap === 0 ? 0 : sold / cap
}

/** Série de bilheteria por dia, terminando hoje. */
export function boxOfficeByDay(
  tickets: Ticket[],
  sessions: Session[],
  daysBack = 7,
  now = Date.now()
): SeriesPoint[] {
  const out: SeriesPoint[] = []
  for (let i = daysBack - 1; i >= 0; i--) {
    const from = startOfDay(now - i * DAY)
    const to = from + DAY
    const total = tickets
      .filter((t) => {
        if (t.status === 'cancelado') return false
        const s = sessionById(sessions, t.sessionId)
        if (!s) return false
        const at = new Date(s.startsAt).getTime()
        return at >= from && at < to
      })
      .reduce((sum, t) => sum + t.price, 0)
    out.push({ label: new Date(from).toISOString(), value: total })
  }
  return out
}

export interface MovieRanking {
  movie: Movie
  tickets: number
  revenue: number
  occupancy: number
}

/** Ranking de filmes por bilheteria na janela informada. */
export function movieRanking(
  sessions: Session[],
  rooms: Room[],
  tickets: Ticket[],
  movies: Movie[],
  daysBack = 7,
  limit = 5,
  now = Date.now()
): MovieRanking[] {
  const from = startOfDay(now - (daysBack - 1) * DAY)
  const rows = new Map<number, { tickets: number; revenue: number; cap: number }>()

  for (const s of sessions) {
    if (new Date(s.startsAt).getTime() < from) continue
    const room = roomById(rooms, s.roomId)
    if (!room) continue
    const active = activeTickets(tickets, s.id)
    const row = rows.get(s.movieId) ?? { tickets: 0, revenue: 0, cap: 0 }
    row.tickets += active.length
    row.revenue += active.reduce((sum, t) => sum + t.price, 0)
    row.cap += roomCapacity(room)
    rows.set(s.movieId, row)
  }

  return [...rows.entries()]
    .map(([movieId, row]) => ({
      movie: movieById(movies, movieId)!,
      tickets: row.tickets,
      revenue: row.revenue,
      occupancy: row.cap === 0 ? 0 : row.tickets / row.cap,
    }))
    .filter((r) => r.movie)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit)
}

/** Ocupação de uma sala na janela, para a página de salas. */
export function roomOccupancy(
  room: Room,
  sessions: Session[],
  tickets: Ticket[],
  daysBack = 7,
  now = Date.now()
): number {
  const from = startOfDay(now - (daysBack - 1) * DAY)
  let sold = 0
  let cap = 0
  for (const s of sessions) {
    if (s.roomId !== room.id) continue
    if (new Date(s.startsAt).getTime() < from) continue
    sold += activeTickets(tickets, s.id).length
    cap += roomCapacity(room)
  }
  return cap === 0 ? 0 : sold / cap
}

/** Quantas sessões acontecem hoje na rede. */
export function sessionCountToday(sessions: Session[], now = Date.now()): number {
  return sessionsOfDay(sessions, now).length
}

// ---- Agregados de catálogo e grade ---------------------------------------

/** Fração legal de meias-entradas por sessão (Lei 12.933/2013). */
export const HALF_PRICE_SHARE = 0.4

/** Gêneros do filme, resolvidos na ordem em que foram cadastrados. */
export function genresOf(movie: Movie, genres: Genre[]): Genre[] {
  return movie.genreIds
    .map((id) => genreById(genres, id))
    .filter((g): g is Genre => g !== undefined)
}

/** A próxima sessão do filme a partir de agora. */
export function nextSessionOf(
  sessions: Session[],
  movieId: number,
  now = Date.now()
): Session | undefined {
  return sessionsOfMovie(sessions, movieId, true, now)[0]
}

/** Quantas sessões o filme ainda tem na grade. */
export function sessionCountOfMovie(
  sessions: Session[],
  movieId: number,
  now = Date.now()
): number {
  return sessionsOfMovie(sessions, movieId, true, now).length
}

/**
 * Dias que a grade ainda cobre, da meia-noite de hoje em diante.
 *
 * O dia de hoje entra mesmo quando a matinê já passou — o site precisa
 * oferecer "hoje" enquanto sobrar uma sessão à noite.
 */
export function scheduleDays(sessions: Session[], now = Date.now(), limit = 7): number[] {
  const today = startOfDay(now)
  const set = new Set<number>()
  for (const s of sessions) {
    const day = startOfDay(new Date(s.startsAt).getTime())
    if (day >= today) set.add(day)
  }
  return [...set].sort((a, b) => a - b).slice(0, limit)
}

/** Formatos presentes na grade — de um filme, quando informado. */
export function formatsAvailable(sessions: Session[], movieId?: number): SessionFormat[] {
  const order: SessionFormat[] = ['2D', '3D', 'IMAX', 'VIP']
  const set = new Set<SessionFormat>()
  for (const s of sessions) {
    if (movieId !== undefined && s.movieId !== movieId) continue
    set.add(s.format)
  }
  return order.filter((f) => set.has(f))
}

/** Filmes com pelo menos uma sessão no dia informado. */
export function moviesOnDay(sessions: Session[], movies: Movie[], dayMs: number): Movie[] {
  const ids = new Set(sessionsOfDay(sessions, dayMs).map((s) => s.movieId))
  return movies.filter((m) => ids.has(m.id))
}

/** Sessões de uma sala, da mais próxima para a mais distante. */
export function sessionsOfRoom(
  sessions: Session[],
  roomId: number,
  fromNow = false,
  now = Date.now()
): Session[] {
  return sessions
    .filter((s) => s.roomId === roomId && (!fromNow || new Date(s.startsAt).getTime() > now))
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
}

/** Sessões de um filme dentro de um dia. */
export function sessionsOfMovieOnDay(
  sessions: Session[],
  movieId: number,
  dayMs: number
): Session[] {
  return sessionsOfDay(sessions, dayMs).filter((s) => s.movieId === movieId)
}

export interface PriceRow {
  format: SessionFormat
  full: number
  half: number
  /** Sessões que praticam este preço na grade inteira. */
  sessions: number
  /** Salas da rede que rodam o formato. */
  rooms: number
}

/**
 * Tabela de preços da rede, derivada da grade.
 *
 * O preço não é uma constante da página: ele sai da sessão, então mexer no
 * valor de uma sala no painel muda a tabela pública sem tocar no texto.
 */
export function priceRows(sessions: Session[], rooms: Room[]): PriceRow[] {
  const order: SessionFormat[] = ['2D', '3D', 'IMAX', 'VIP']
  const map = new Map<SessionFormat, { full: number; half: number; sessions: number }>()

  for (const s of sessions) {
    const row = map.get(s.format)
    if (row) {
      row.sessions++
      row.full = Math.min(row.full, s.priceFull)
      row.half = Math.min(row.half, s.priceHalf)
    } else {
      map.set(s.format, { full: s.priceFull, half: s.priceHalf, sessions: 1 })
    }
  }

  return order
    .filter((format) => map.has(format))
    .map((format) => {
      const row = map.get(format)!
      return {
        format,
        full: row.full,
        half: row.half,
        sessions: row.sessions,
        rooms: rooms.filter((r) => r.kind === format).length,
      }
    })
}

// ---- Bilheteria ---------------------------------------------------------

/** Soma o preço dos ingressos que não foram cancelados. */
export function ticketsRevenue(tickets: Ticket[]): number {
  return tickets.reduce((sum, t) => (t.status === 'cancelado' ? sum : sum + t.price), 0)
}

/** Ingressos da janela, pela data da sessão — é assim que a bilheteria fecha. */
export function ticketsInRange(
  tickets: Ticket[],
  sessions: Session[],
  daysBack = 7,
  now = Date.now()
): Ticket[] {
  const from = startOfDay(now - (daysBack - 1) * DAY)
  const to = startOfDay(now) + DAY
  return tickets.filter((t) => {
    const s = sessionById(sessions, t.sessionId)
    if (!s) return false
    const at = new Date(s.startsAt).getTime()
    return at >= from && at < to
  })
}

export interface ChannelRow {
  channel: TicketChannel
  tickets: number
  revenue: number
}

/** Vendas por canal — site, aplicativo, bilheteria e totem. */
export function salesByChannel(tickets: Ticket[]): ChannelRow[] {
  const order: TicketChannel[] = ['site', 'app', 'bilheteria', 'totem']
  return order
    .map((channel) => {
      const list = tickets.filter((t) => t.channel === channel && t.status !== 'cancelado')
      return { channel, tickets: list.length, revenue: ticketsRevenue(list) }
    })
    .filter((row) => row.tickets > 0)
}

/** Quantos ingressos saíram inteira e quantos saíram meia. */
export function ticketKindSplit(tickets: Ticket[]): { inteira: number; meia: number } {
  let inteira = 0
  let meia = 0
  for (const t of tickets) {
    if (t.status === 'cancelado') continue
    if (t.kind === 'meia') meia++
    else inteira++
  }
  return { inteira, meia }
}

export interface SlotRow {
  /** Hora cheia em que a faixa começa. */
  hour: number
  sold: number
  capacity: number
  occupancy: number
}

/**
 * Ocupação por faixa de horário do dia.
 *
 * É o número que explica a matinê vazia e a sessão das 21h lotada — e o que o
 * gerente usa para decidir onde colocar a estreia.
 */
export function occupancyBySlot(
  sessions: Session[],
  rooms: Room[],
  tickets: Ticket[],
  daysBack = 7,
  now = Date.now()
): SlotRow[] {
  const from = startOfDay(now - (daysBack - 1) * DAY)
  const map = new Map<number, { sold: number; capacity: number }>()

  for (const s of sessions) {
    const at = new Date(s.startsAt).getTime()
    if (at < from) continue
    const room = roomById(rooms, s.roomId)
    if (!room) continue
    const hour = new Date(at).getHours()
    const row = map.get(hour) ?? { sold: 0, capacity: 0 }
    row.sold += activeTickets(tickets, s.id).length
    row.capacity += roomCapacity(room)
    map.set(hour, row)
  }

  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([hour, row]) => ({
      hour,
      sold: row.sold,
      capacity: row.capacity,
      occupancy: row.capacity === 0 ? 0 : row.sold / row.capacity,
    }))
}

export interface WeekdayPriceRow {
  /** 0 = domingo, seguindo `Date#getDay`. */
  weekday: number
  prices: Partial<Record<SessionFormat, { full: number; half: number }>>
}

/**
 * Matriz dia da semana x formato com o preço praticado na grade.
 *
 * A tabela pública sai daqui em vez de uma constante escrita à mão: se a
 * quinta passar a ter sessão IMAX, a linha aparece sozinha.
 */
export function priceMatrix(sessions: Session[]): WeekdayPriceRow[] {
  const rows: WeekdayPriceRow[] = []
  for (let weekday = 0; weekday < 7; weekday++) rows.push({ weekday, prices: {} })

  for (const s of sessions) {
    const weekday = new Date(s.startsAt).getDay()
    const row = rows[weekday]
    const current = row.prices[s.format]
    if (!current) {
      row.prices[s.format] = { full: s.priceFull, half: s.priceHalf }
    } else {
      current.full = Math.min(current.full, s.priceFull)
      current.half = Math.min(current.half, s.priceHalf)
    }
  }
  return rows
}

/**
 * Série de bilheteria de uma janela que também olha para a frente.
 *
 * A grade de um cinema é publicada com dias de antecedência, então o gráfico do
 * gerente precisa mostrar o que já vendeu das sessões que ainda vão acontecer:
 * olhar só para trás esconde metade da semana.
 */
export function boxOfficeWindow(
  tickets: Ticket[],
  sessions: Session[],
  daysBack = 1,
  daysAhead = 6,
  now = Date.now()
): SeriesPoint[] {
  const out: SeriesPoint[] = []
  for (let offset = -daysBack; offset <= daysAhead; offset++) {
    const from = startOfDay(now + offset * DAY)
    const to = from + DAY
    const total = tickets
      .filter((t) => {
        if (t.status === 'cancelado') return false
        const s = sessionById(sessions, t.sessionId)
        if (!s) return false
        const at = new Date(s.startsAt).getTime()
        return at >= from && at < to
      })
      .reduce((sum, ticket) => sum + ticket.price, 0)
    out.push({ label: new Date(from).toISOString(), value: total })
  }
  return out
}
