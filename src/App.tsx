import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MutationCache, QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { I18nProvider, useI18n } from '@/i18n'
import { AuthProvider, useAuth } from '@/state/AuthProvider'
import { BabyProvider } from '@/state/BabyProvider'
import { ToastProvider, useToast } from '@/components/Toast'
import { notify, setNotifier } from '@/lib/notify'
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
  // Every write that fails says so, wherever it was fired from. Some screens
  // also show the reason in place, and then the family hears it twice, which
  // is the better of the two mistakes.
  mutationCache: new MutationCache({ onError: () => notify('common.writeFailed') }),
})

/** Lends the toast and the translations to whatever is outside the tree. */
function Notifications() {
  const { show } = useToast()
  const { t } = useI18n()
  useEffect(() => {
    setNotifier((key) => show(t(key)))
    return () => setNotifier(null)
  }, [show, t])
  return null
}

/**
 * What each table's rows are read through. Finishing a plate writes to four
 * of these at once, a row at a time, and the whole app used to reload once
 * per row — every open screen, every list, the lot. Now a row says which
 * lists it could have changed, and they are reloaded together, once.
 */
const AFFECTS: Record<string, string[]> = {
  families: ['family'],
  profiles: ['profiles'],
  babies: ['babies'],
  foods: ['foods', 'food'],
  baby_foods: ['foods', 'food'],
  recipes: ['recipes', 'recipe', 'recipeStats', 'recipesForFood'],
  recipe_ingredients: ['recipes', 'recipe', 'recipesForFood'],
  meals: ['meals', 'mealsForFood', 'recipeStats'],
  meal_items: ['meals', 'mealsForFood'],
  consumptions: ['consumptions', 'foods', 'food', 'recipeStats'],
  reactions: ['reactions'],
  shopping_items: ['shopping'],
  invitations: ['invitations', 'my-invitations'],
  // A rate-limit log nobody reads: there is nothing on screen to refresh.
  invitation_attempts: [],
}

/** Keeps both parents in sync: a change by one of them refreshes the other. */
function RealtimeSync() {
  const qc = useQueryClient()
  const { profile } = useAuth()

  useEffect(() => {
    if (!profile?.family_id) return
    // A single write is many rows. They are collected for a moment and the
    // lists they touch are reloaded once, instead of once per row.
    const pending = new Set<string>()
    let timer: number | undefined

    const flush = () => {
      timer = undefined
      const keys = [...pending]
      pending.clear()
      // A table nobody mapped is a table added since: reload everything
      // rather than quietly show stale data.
      if (keys.includes('*')) qc.invalidateQueries()
      else for (const k of keys) void qc.invalidateQueries({ queryKey: [k] })
    }

    const channel = supabase
      .channel('family-sync')
      .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
        const table = (payload as { table?: string }).table ?? ''
        for (const k of AFFECTS[table] ?? ['*']) pending.add(k)
        if (timer === undefined) timer = window.setTimeout(flush, 250)
      })
      .subscribe()

    return () => {
      window.clearTimeout(timer)
      void supabase.removeChannel(channel)
    }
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
            <Notifications />
            <BrowserRouter basename={BASENAME}>
              <Shell />
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </I18nProvider>
  )
}
