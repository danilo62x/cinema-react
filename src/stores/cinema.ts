import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { seedData } from '@/data/mock'
import { findConflict, halfPriceLeft, roomById, slugify } from '@/data/query'
import type {
  Combo,
  Customer,
  Genre,
  Movie,
  Room,
  SeatSelectResult,
  Session,
  SessionConflict,
  Theater,
  Ticket,
  TicketKind,
} from '@/data/types'

/**
 * A semente nasce com as datas ancoradas em "agora". Se a demonstração ficar
 * guardada no navegador por muito tempo, a grade inteira já teria passado e o
 * site abriria sem nada em cartaz — por isso ela é refeita depois de algumas
 * horas.
 */
const SEED_TTL_MS = 6 * 3_600_000

/** Assentos por compra. É o limite que quase toda rede pratica no site. */
export const MAX_SEATS_PER_PURCHASE = 6

const nextId = (list: { id: number }[]) => (list.length ? Math.max(...list.map((i) => i.id)) + 1 : 1)

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function makeCode(): string {
  let out = ''
  for (let i = 0; i < 4; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
  }
  return `SSA-${out}`
}

/** Um assento escolhido no mapa, antes de virar ingresso. */
export interface SeatPick {
  code: string
  kind: TicketKind
}

export interface BuyResult {
  ok: boolean
  tickets: Ticket[]
}

interface CinemaState {
  genres: Genre[]
  theaters: Theater[]
  rooms: Room[]
  movies: Movie[]
  sessions: Session[]
  tickets: Ticket[]
  customers: Customer[]
  combos: Combo[]
  seededAt: number

  /** Sessão cuja seleção de poltronas está aberta. */
  selectionSessionId: number | null
  selection: SeatPick[]

  // seleção de poltronas (site público)
  openSelection: (sessionId: number) => void
  toggleSeat: (sessionId: number, code: string) => SeatSelectResult
  setSeatKind: (code: string, kind: TicketKind) => void
  clearSelection: () => void
  selectionTotal: () => number
  buySelection: (customerId: number) => BuyResult

  // ingressos
  cancelTicket: (ticketId: number) => void
  useTicket: (ticketId: number) => void

  // filmes
  saveMovie: (patch: Partial<Movie> & { id?: number }) => Movie
  removeMovie: (id: number) => void

  // sessões
  saveSession: (
    patch: Partial<Session> & { id?: number }
  ) => { ok: true; session: Session } | { ok: false; conflict: SessionConflict }
  removeSession: (id: number) => void

  // salas
  saveRoom: (patch: Partial<Room> & { id?: number }) => Room
  toggleSeatBlock: (roomId: number, code: string) => void

  resetSeed: () => void
}

function freshSeed() {
  const seed = seedData()
  return { ...seed, seededAt: Date.now() }
}

export const useCinemaStore = create<CinemaState>()(
  persist(
    (set, get) => ({
      ...freshSeed(),
      selectionSessionId: null,
      selection: [],

      // ---- seleção de poltronas ----------------------------------------

      openSelection(sessionId) {
        // Trocar de sessão zera a escolha: assento é por sessão, não global.
        if (get().selectionSessionId !== sessionId) {
          set({ selectionSessionId: sessionId, selection: [] })
        }
      },

      toggleSeat(sessionId, code) {
        const state = get()
        if (state.selectionSessionId !== sessionId) {
          set({ selectionSessionId: sessionId, selection: [] })
        }
        const current = get().selection
        const already = current.find((s) => s.code === code)
        if (already) {
          set({ selection: current.filter((s) => s.code !== code) })
          return { ok: true }
        }

        const session = state.sessions.find((s) => s.id === sessionId)
        const room = session ? roomById(state.rooms, session.roomId) : undefined
        if (!session || !room) return { ok: false, error: 'bloqueada' }

        if (room.blocked.includes(code)) return { ok: false, error: 'bloqueada' }
        const taken = state.tickets.some(
          (t) => t.sessionId === sessionId && t.seat === code && t.status !== 'cancelado'
        )
        if (taken) return { ok: false, error: 'ocupada' }
        if (current.length >= MAX_SEATS_PER_PURCHASE) {
          return { ok: false, error: 'limite', limit: MAX_SEATS_PER_PURCHASE }
        }

        set({ selection: [...current, { code, kind: 'inteira' }] })
        return { ok: true }
      },

      /**
       * Troca inteira/meia de um assento já escolhido.
       *
       * A meia só entra enquanto houver cota: o teto de 40% conta as meias já
       * vendidas mais as que estão nesta seleção.
       */
      setSeatKind(code, kind) {
        const state = get()
        const session = state.sessions.find((s) => s.id === state.selectionSessionId)
        const room = session ? roomById(state.rooms, session.roomId) : undefined
        if (!session || !room) return

        if (kind === 'meia') {
          const left = halfPriceLeft(room, state.tickets, session.id)
          const picked = state.selection.filter((s) => s.kind === 'meia' && s.code !== code).length
          if (picked >= left) return
        }

        set({
          selection: state.selection.map((s) => (s.code === code ? { ...s, kind } : s)),
        })
      },

      clearSelection() {
        set({ selectionSessionId: null, selection: [] })
      },

      selectionTotal() {
        const state = get()
        const session = state.sessions.find((s) => s.id === state.selectionSessionId)
        if (!session) return 0
        return state.selection.reduce(
          (sum, s) => sum + (s.kind === 'meia' ? session.priceHalf : session.priceFull),
          0
        )
      },

      buySelection(customerId) {
        const state = get()
        const session = state.sessions.find((s) => s.id === state.selectionSessionId)
        if (!session || state.selection.length === 0) return { ok: false, tickets: [] }

        let id = nextId(state.tickets)
        const now = new Date().toISOString()
        const created: Ticket[] = state.selection.map((pick) => ({
          id: id++,
          code: makeCode(),
          sessionId: session.id,
          seat: pick.code,
          kind: pick.kind,
          price: pick.kind === 'meia' ? session.priceHalf : session.priceFull,
          customerId,
          channel: 'site',
          status: 'valido',
          boughtAt: now,
        }))

        set({
          tickets: [...state.tickets, ...created],
          selection: [],
          selectionSessionId: null,
        })
        return { ok: true, tickets: created }
      },

      // ---- ingressos ---------------------------------------------------

      cancelTicket(ticketId) {
        set({
          tickets: get().tickets.map((t) =>
            t.id === ticketId ? { ...t, status: 'cancelado' } : t
          ),
        })
      },

      useTicket(ticketId) {
        set({
          tickets: get().tickets.map((t) => (t.id === ticketId ? { ...t, status: 'usado' } : t)),
        })
      },

      // ---- filmes ------------------------------------------------------

      saveMovie(patch) {
        const state = get()
        if (patch.id) {
          const updated = state.movies.map((m) => (m.id === patch.id ? { ...m, ...patch } : m))
          set({ movies: updated })
          return updated.find((m) => m.id === patch.id)!
        }
        const movie: Movie = {
          id: nextId(state.movies),
          slug: slugify(patch.title ?? 'novo-filme'),
          title: patch.title ?? 'Novo filme',
          originalTitle: patch.originalTitle ?? patch.title ?? '',
          synopsis: patch.synopsis ?? '',
          cast: patch.cast ?? [],
          director: patch.director ?? '',
          distributor: patch.distributor ?? '',
          durationMin: patch.durationMin ?? 100,
          rating: patch.rating ?? 'L',
          genreIds: patch.genreIds ?? [],
          status: patch.status ?? 'em-breve',
          releaseAt: patch.releaseAt ?? new Date().toISOString(),
          posterSeed: patch.posterSeed ?? `poster-${Date.now()}`,
          backdropSeed: patch.backdropSeed ?? `poster-${Date.now()}-back`,
          score: patch.score ?? 0,
        }
        set({ movies: [...state.movies, movie] })
        return movie
      },

      removeMovie(id) {
        const state = get()
        const sessionIds = state.sessions.filter((s) => s.movieId === id).map((s) => s.id)
        set({
          movies: state.movies.filter((m) => m.id !== id),
          sessions: state.sessions.filter((s) => s.movieId !== id),
          tickets: state.tickets.filter((t) => !sessionIds.includes(t.sessionId)),
        })
      },

      // ---- sessões -----------------------------------------------------

      /**
       * Grava a sessão só se a sala estiver livre no intervalo.
       *
       * A validação vive aqui, não na página: o editor, a duplicação de grade e
       * qualquer outra tela que crie sessão precisam da mesma recusa.
       */
      saveSession(patch) {
        const state = get()
        const movieId = patch.movieId ?? state.sessions.find((s) => s.id === patch.id)?.movieId
        const roomId = patch.roomId ?? state.sessions.find((s) => s.id === patch.id)?.roomId
        const startsAt = patch.startsAt ?? state.sessions.find((s) => s.id === patch.id)?.startsAt

        if (movieId && roomId && startsAt) {
          const conflict = findConflict(
            { movieId, roomId, startsAt },
            state.sessions,
            state.movies,
            state.rooms,
            patch.id
          )
          if (conflict) return { ok: false, conflict }
        }

        if (patch.id) {
          const updated = state.sessions.map((s) => (s.id === patch.id ? { ...s, ...patch } : s))
          set({ sessions: updated })
          return { ok: true, session: updated.find((s) => s.id === patch.id)! }
        }

        const room = roomById(state.rooms, roomId ?? 0)
        const session: Session = {
          id: nextId(state.sessions),
          movieId: movieId ?? state.movies[0]?.id ?? 1,
          roomId: roomId ?? state.rooms[0]?.id ?? 1,
          startsAt: startsAt ?? new Date().toISOString(),
          format: patch.format ?? room?.kind ?? '2D',
          audio: patch.audio ?? 'legendado',
          priceFull: patch.priceFull ?? 34,
          priceHalf: patch.priceHalf ?? 17,
        }
        set({ sessions: [...state.sessions, session] })
        return { ok: true, session }
      },

      removeSession(id) {
        const state = get()
        set({
          sessions: state.sessions.filter((s) => s.id !== id),
          tickets: state.tickets.filter((t) => t.sessionId !== id),
        })
      },

      // ---- salas -------------------------------------------------------

      saveRoom(patch) {
        const state = get()
        if (patch.id) {
          const updated = state.rooms.map((r) => (r.id === patch.id ? { ...r, ...patch } : r))
          set({ rooms: updated })
          return updated.find((r) => r.id === patch.id)!
        }
        const room: Room = {
          id: nextId(state.rooms),
          theaterId: patch.theaterId ?? state.theaters[0]?.id ?? 1,
          name: patch.name ?? 'Nova sala',
          kind: patch.kind ?? '2D',
          rows: patch.rows ?? ['A', 'B', 'C', 'D', 'E', 'F'],
          seatsPerRow: patch.seatsPerRow ?? 12,
          aisleAfter: patch.aisleAfter ?? [4, 8],
          special: patch.special ?? [],
          blocked: patch.blocked ?? [],
          cleanupMin: patch.cleanupMin ?? 20,
        }
        set({ rooms: [...state.rooms, room] })
        return room
      },

      /** Liga/desliga uma poltrona por manutenção, direto no mapa do painel. */
      toggleSeatBlock(roomId, code) {
        set({
          rooms: get().rooms.map((r) =>
            r.id === roomId
              ? {
                  ...r,
                  blocked: r.blocked.includes(code)
                    ? r.blocked.filter((c) => c !== code)
                    : [...r.blocked, code],
                }
              : r
          ),
        })
      },

      resetSeed() {
        set({ ...freshSeed(), selectionSessionId: null, selection: [] })
      },
    }),
    {
      name: 'cn-data',
      partialize: (s) => ({
        genres: s.genres,
        theaters: s.theaters,
        rooms: s.rooms,
        movies: s.movies,
        sessions: s.sessions,
        tickets: s.tickets,
        customers: s.customers,
        combos: s.combos,
        seededAt: s.seededAt,
      }),
      onRehydrateStorage: () => (state) => {
        // Semente velha = grade toda no passado. Refaz em vez de mostrar um
        // cinema sem nenhuma sessão futura.
        if (state && Date.now() - state.seededAt > SEED_TTL_MS) state.resetSeed()
      },
    }
  )
)
