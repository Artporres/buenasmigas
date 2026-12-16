import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { clearPhotos } from '@/lib/photos'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/lib/types'
import { useI18n } from '@/i18n'

interface AuthValue {
  session: Session | null
  profile: Profile | null
  profileError: string | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<{ needsConfirm: boolean }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const { lang, setLang } = useI18n()

  async function loadProfile(activeSession: Session | null) {
    if (!activeSession) {
      setProfile(null)
      setProfileError(null)
      return
    }
    const name = (activeSession.user.user_metadata?.display_name as string) ?? ''
    const { data, error } = await supabase.rpc('ensure_profile', {
      p_display_name: name,
      p_locale: lang,
    })
    if (error) {
      console.error('ensure_profile failed', error)
      setProfile(null)
      setProfileError(error.message || 'unknown')
      return
    }
    setProfileError(null)
    const p = (Array.isArray(data) ? data[0] : data) as Profile
    setProfile(p ?? null)
    // El perfil manda sobre la copia local. Antes esto solo se aplicaba si
    // no había nada en localStorage, y nunca lo había: I18nProvider escribe
    // ahí nada más montarse, mucho antes de que llegue el perfil. Así que el
    // idioma que elegías no viajaba a tu otro móvil, que se quedaba con el
    // del navegador. `ensure_profile` no toca `locale` de un perfil que ya
    // existe, así que lo de la base de datos es lo que tú elegiste.
    if (p?.locale === 'en' || p?.locale === 'es') setLang(p.locale)
  }

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      await loadProfile(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      void loadProfile(newSession)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const value = useMemo<AuthValue>(
    () => ({
      session,
      profile,
      profileError,
      loading,
      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      },
      async signUp(email, password, name) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name },
            // A dónde vuelve el enlace del correo. Sin esto lo decide el
            // «Site URL» del panel de Supabase, que es un segundo sitio
            // donde acordarse de la dirección cuando la app se mueve: al
            // renombrar el repositorio se quedó apuntando a una página que
            // ya no existe, y quien confirmaba desde el navegador acababa
            // en un 404 (la cuenta sí quedaba confirmada, porque eso pasa
            // antes de la redirección). La app sabe dónde la sirven.
            //
            // Supabase solo respeta esta dirección si encaja con alguna de
            // sus «Redirect URLs»; si no, vuelve a caer en el Site URL.
            emailRedirectTo: new URL(import.meta.env.BASE_URL, location.origin).href,
          },
        })
        if (error) throw error
        return { needsConfirm: !data.session }
      },
      async signOut() {
        // Deleting an account signs out right afterwards, and by then the
        // server has nothing left to revoke. Whatever it answers, this device
        // ends up signed out.
        try {
          await supabase.auth.signOut()
        } catch {
          await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined)
        }
        clearPhotos()
        setProfile(null)
        setProfileError(null)
      },
      async refreshProfile() {
        const { data } = await supabase.auth.getSession()
        await loadProfile(data.session)
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session, profile, profileError, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
