import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: number
  name: string
  email: string
  role: string
  organization?: string
  /** Cinema da rede onde o gerente trabalha. */
  theater?: string
}

/** Conta sugerida na tela de login. Qualquer e-mail/senha entra. */
export const DEMO_CREDENTIALS = { email: 'gerente@sessao.com', password: 'demo123' }

interface AuthState {
  user: User | null
  isAuthenticated: () => boolean
  login: (email: string, password: string) => Promise<boolean>
  register: (name: string, email: string, password: string) => Promise<boolean>
  logout: () => void
  updateProfile: (patch: Partial<User>) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated() {
        return get().user !== null
      },
      // Autenticação fictícia: qualquer e-mail/senha não vazios entram.
      async login(email, password) {
        await new Promise((r) => setTimeout(r, 500))
        if (!email || !password) return false
        const isDemo = email === DEMO_CREDENTIALS.email
        const raw = email.split('@')[0].replace(/[._-]/g, ' ') || 'Gerente'
        const name = isDemo ? 'Rosana Delfino' : raw.charAt(0).toUpperCase() + raw.slice(1)
        set({
          user: {
            id: 1,
            name,
            email,
            role: 'Gerente de operações',
            organization: 'Rede Sessão',
            theater: 'Sessão Centro',
          },
        })
        return true
      },
      async register(name, email, password) {
        await new Promise((r) => setTimeout(r, 500))
        if (!name || !email || !password) return false
        set({ user: { id: 1, name, email, role: 'Assistente de bilheteria', organization: '', theater: '' } })
        return true
      },
      logout() {
        set({ user: null })
      },
      updateProfile(patch) {
        const user = get().user
        if (!user) return
        set({ user: { ...user, ...patch } })
      },
    }),
    { name: 'cn-auth', partialize: (s) => ({ user: s.user }) }
  )
)
