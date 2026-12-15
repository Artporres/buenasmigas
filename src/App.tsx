import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { I18nProvider } from '@/i18n'
import { AuthProvider, useAuth } from '@/state/AuthProvider'
import { BabyProvider } from '@/state/BabyProvider'
import { ToastProvider } from '@/components/Toast'
import { BottomNav } from '@/components/Layout'
import { Spinner } from '@/components/ui'
import { Setup } from '@/pages/Setup'
import { Login } from '@/pages/Login'
import { AccessBlocked } from '@/pages/AccessBlocked'
import { Onboarding } from '@/pages/Onboarding'
import { Home } from '@/pages/Home'
import { Foods } from '@/pages/Foods'
import { FoodDetail } from '@/pages/FoodDetail'
import { Planner } from '@/pages/Planner'
import { Recipes } from '@/pages/Recipes'
import { RecipeDetail } from '@/pages/RecipeDetail'
import { History } from '@/pages/History'
import { Account } from '@/pages/account/Account'
import { AccountYou } from '@/pages/account/AccountYou'
import { AccountBaby } from '@/pages/account/AccountBaby'
import { AccountFamily } from '@/pages/account/AccountFamily'
import { AccountData } from '@/pages/account/AccountData'

/** '' while developing, '/littlebites' once served from GitHub Pages. */
const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '')

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: true, retry: 1 } },
})

/** Keeps both parents in sync: any change in the family data refreshes the UI. */
function RealtimeSync() {
  const qc = useQueryClient()
  const { profile } = useAuth()

  useEffect(() => {
    if (!profile?.family_id) return
    const channel = supabase
      .channel('family-sync')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {
        qc.invalidateQueries()
      })
      .subscribe()
    return () => { void supabase.removeChannel(channel) }
  }, [profile?.family_id, qc])

  return null
}

function Shell() {
  const { session, profile, profileError, loading } = useAuth()

  if (loading) {
    return <div className="flex min-h-full items-center justify-center"><Spinner /></div>
  }
  if (!session) return <Login />
  if (!profile) {
    // signed in but with no profile row: either still loading, or the database said no
    return profileError
      ? <AccessBlocked />
      : <div className="flex min-h-full items-center justify-center"><Spinner /></div>
  }
  // A profile with no family has not chosen one yet: create or join, nothing else.
  if (!profile.family_id) return <Onboarding />

  return (
    <BabyProvider>
      <RealtimeSync />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/foods" element={<Foods />} />
        <Route path="/foods/:id" element={<FoodDetail />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="/recipes" element={<Recipes />} />
        <Route path="/recipes/:id" element={<RecipeDetail />} />
        <Route path="/history" element={<History />} />
        <Route path="/profile" element={<Account />} />
        <Route path="/profile/you" element={<AccountYou />} />
        <Route path="/profile/baby" element={<AccountBaby />} />
        <Route path="/profile/family" element={<AccountFamily />} />
        <Route path="/profile/data" element={<AccountData />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav />
    </BabyProvider>
  )
}

export default function App() {
  if (!isSupabaseConfigured) {
    return (
      <I18nProvider>
        <Setup />
      </I18nProvider>
    )
  }
  return (
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter basename={BASENAME}>
              <Shell />
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </I18nProvider>
  )
}
