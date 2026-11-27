import { useEffect, lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import PublicLayout from '@/components/layout/PublicLayout'
import AppLayout from '@/components/layout/AppLayout'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'

// Site público
const HomePage = lazy(() => import('@/pages/public/HomePage'))
const MoviesPage = lazy(() => import('@/pages/public/MoviesPage'))
const MoviePage = lazy(() => import('@/pages/public/MoviePage'))
const SessionPage = lazy(() => import('@/pages/public/SessionPage'))
const MyTicketsPage = lazy(() => import('@/pages/public/MyTicketsPage'))
const PricesPage = lazy(() => import('@/pages/public/PricesPage'))

// Autenticação (layout em branco)
const LoginPage = lazy(() => import('@/pages/public/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/public/RegisterPage'))

// Área do gerente
const DashboardPage = lazy(() => import('@/pages/app/DashboardPage'))
const MoviesAdminPage = lazy(() => import('@/pages/app/MoviesAdminPage'))
const SessionsAdminPage = lazy(() => import('@/pages/app/SessionsAdminPage'))
const SessionEditorPage = lazy(() => import('@/pages/app/SessionEditorPage'))
const RoomsPage = lazy(() => import('@/pages/app/RoomsPage'))
const SalesPage = lazy(() => import('@/pages/app/SalesPage'))
const SettingsPage = lazy(() => import('@/pages/app/SettingsPage'))
const NotFoundPage = lazy(() => import('@/pages/app/NotFoundPage'))

function RequireAuth({ children }: { children: ReactNode }) {
  const isAuth = useAuthStore((s) => s.isAuthenticated())
  const location = useLocation()
  if (!isAuth) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  }
  return <>{children}</>
}

function PageLoader() {
  return (
    <div
      className="flex h-screen w-full items-center justify-center"
      style={{ backgroundColor: 'var(--tx-body-bg)' }}
    >
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
    </div>
  )
}

export default function App() {
  const applyTheme = useUiStore((s) => s.applyTheme)

  useEffect(() => {
    applyTheme()
    document.title = 'Sessão — Cinema'
  }, [applyTheme])

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Site público */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/filmes" element={<MoviesPage />} />
          <Route path="/filme/:slug" element={<MoviePage />} />
          <Route path="/sessao/:id" element={<SessionPage />} />
          <Route path="/meus-ingressos" element={<MyTicketsPage />} />
          <Route path="/precos" element={<PricesPage />} />
        </Route>

        {/* Autenticação */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        {/* Área do gerente */}
        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="filmes" element={<MoviesAdminPage />} />
          <Route path="sessoes" element={<SessionsAdminPage />} />
          <Route path="sessoes/:id" element={<SessionEditorPage />} />
          <Route path="salas" element={<RoomsPage />} />
          <Route path="vendas" element={<SalesPage />} />
          <Route path="configuracoes" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
