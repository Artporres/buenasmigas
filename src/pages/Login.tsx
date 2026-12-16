import { useState } from 'react'
import { useAuth } from '@/state/AuthProvider'
import { authErrorKey } from '@/lib/authError'
import { useI18n } from '@/i18n'
import { Button, Card, Checkbox, Field, Input, Sheet } from '@/components/ui'
import { PrivacyNotice } from '@/components/PrivacyNotice'

export function Login() {
  const { t, lang, setLang } = useI18n()
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  // La clave, no la frase ya traducida: en esta pantalla está el botón
  // EN/ES, y un error escrito en el idioma de hace dos toques se queda
  // ahí plantado mientras el resto cambia.
  const [error, setError] = useState<{ key: string | null; raw: string } | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [privacyOpen, setPrivacyOpen] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setBusy(true)
    try {
      if (mode === 'in') {
        await signIn(email.trim(), password)
      } else {
        const { needsConfirm } = await signUp(email.trim(), password, name.trim())
        if (needsConfirm) {
          setInfo(t('auth.checkEmail'))
          setMode('in')
        }
      }
    } catch (err) {
      setError({ key: authErrorKey(err), raw: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-5 p-6">
      <div className="flex justify-end">
        <button
          onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
          className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-on-surface-variant ring-1 ring-outline-variant"
        >
          {lang === 'es' ? 'EN' : 'ES'}
        </button>
      </div>

      <div className="text-center">
        <div className="mx-auto mb-3 h-16 w-16">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="h-16 w-16" />
        </div>
        <h1 className="font-display text-display text-on-surface">{t('app.name')}</h1>
        <p className="mt-1 text-sm text-on-surface-variant">{t('app.tagline')}</p>
      </div>

      <Card className="p-5">
        <form onSubmit={submit} className="space-y-3">
          {mode === 'up' && (
            <Field label={t('auth.name')}>
              <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </Field>
          )}
          <Field label={t('auth.email')}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              autoComplete="email" required />
          </Field>
          <Field label={t('auth.password')} hint={mode === 'up' ? t('auth.minPassword') : undefined}>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required minLength={6} />
          </Field>

          {/* Consent is asked for once, here, and written down with the date
              and the version of the notice when the family is created. */}
          {mode === 'up' && (
            <div className="space-y-1.5">
              <Checkbox
                checked={accepted}
                onChange={setAccepted}
                label={t('privacy.accept')}
                hint={t('privacy.acceptHint')}
              />
              <button
                type="button"
                onClick={() => setPrivacyOpen(true)}
                className="px-1 text-xs font-medium text-primary underline"
              >
                {t('privacy.read')}
              </button>
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-error-container px-3 py-2 text-sm text-error">
              {error.key ? t(error.key) : error.raw}
            </p>
          )}
          {info && <p className="rounded-xl bg-primary-container px-3 py-2 text-sm text-primary">{info}</p>}

          <Button type="submit" className="w-full" disabled={busy || (mode === 'up' && !accepted)}>
            {mode === 'in' ? t('auth.signIn') : t('auth.signUp')}
          </Button>
        </form>

        <button
          onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(null) }}
          className="mt-3 w-full text-center text-sm font-semibold text-primary"
        >
          {mode === 'in' ? t('auth.noAccount') : t('auth.haveAccount')}
        </button>
      </Card>

      <p className="px-4 text-center text-xs text-on-surface-variant">{t('auth.intro')}</p>

      <Sheet open={privacyOpen} onClose={() => setPrivacyOpen(false)} title={t('privacy.title')}>
        <PrivacyNotice />
      </Sheet>
    </div>
  )
}
