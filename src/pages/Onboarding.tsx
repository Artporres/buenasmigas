/**
 * Where a new account lands: with a profile but no family yet.
 *
 * Two routes out, never more than two screens each. Creating a family asks
 * for the three things the app cannot work without — a name for the family,
 * the baby's and their birthday — and then offers to bring in the other
 * parent. Joining one asks for the code and shows whose family it is before
 * anything happens, because a code can be mistyped or forwarded and a person
 * reading "you are joining the Pérez family" is the last check that holds.
 */
import { useState } from 'react'
import { Check, ChevronRight, Home, LogOut, Sparkles, UserPlus } from 'lucide-react'
import { useAuth } from '@/state/AuthProvider'
import { useI18n } from '@/i18n'
import type { Lang } from '@/i18n'
import { pictureFor } from '@/lib/images'
import {
  familyErrorKey, tidyCode, useAcceptInvitation, useCreateFamily, useInviteMember,
  useMyInvitations, usePeekInvitation,
} from '@/data/family'
import type { InvitationPreview } from '@/data/family'
import { Button, Card, Field, Input, Sheet, cn } from '@/components/ui'
import { PrivacyNotice } from '@/components/PrivacyNotice'
import { CodeCard } from '@/components/CodeCard'

type Step = 'welcome' | 'create' | 'invite' | 'join'

export function Onboarding() {
  const { t, lang, setLang } = useI18n()
  const { profile, refreshProfile, signOut } = useAuth()
  const [step, setStep] = useState<Step>('welcome')
  const [privacyOpen, setPrivacyOpen] = useState(false)

  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col gap-5 p-5">
      <header className="flex items-center justify-between">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="h-9 w-9" />
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLang(lang === 'es' ? 'en' : ('es' as Lang))}
            className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-on-surface-variant ring-1 ring-outline-variant"
          >
            {lang === 'es' ? 'EN' : 'ES'}
          </button>
          <button
            onClick={() => void signOut()}
            aria-label={t('auth.signOut')}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-on-surface-variant ring-1 ring-outline-variant"
          >
            <LogOut size={15} />
          </button>
        </div>
      </header>

      {step === 'welcome' && (
        <Welcome
          onCreate={() => setStep('create')}
          onJoin={() => setStep('join')}
          onPrivacy={() => setPrivacyOpen(true)}
        />
      )}
      {step === 'create' && (
        <CreateFamily onBack={() => setStep('welcome')} onDone={() => setStep('invite')} />
      )}
      {step === 'invite' && <InviteFirst onDone={() => void refreshProfile()} />}
      {step === 'join' && <JoinFamily onBack={() => setStep('welcome')} />}

      <p className="mt-auto pt-4 text-center text-[11px] text-muted">{profile?.email}</p>

      <Sheet open={privacyOpen} onClose={() => setPrivacyOpen(false)} title={t('privacy.title')}>
        <PrivacyNotice />
      </Sheet>
    </div>
  )
}

/* ---------------------------------------------------------------- welcome */

function Welcome({
  onCreate, onJoin, onPrivacy,
}: {
  onCreate: () => void
  onJoin: () => void
  onPrivacy: () => void
}) {
  const { t } = useI18n()
  const { data: invites = [] } = useMyInvitations()
  const accept = useAcceptInvitation()
  const { refreshProfile } = useAuth()
  const [error, setError] = useState<string | null>(null)

  async function acceptNow(code: string) {
    setError(null)
    try {
      await accept.mutateAsync(code)
      await refreshProfile()
    } catch (e) {
      setError(t(familyErrorKey(e)))
    }
  }

  return (
    <>
      <Collage />

      <div>
        <h1 className="font-display text-display leading-tight text-on-surface">{t('onb.title')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{t('onb.body')}</p>
      </div>

      {invites.map((i) => (
        <Card key={i.code} className="space-y-3 border-l-4 border-l-primary p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary">
              <Sparkles size={18} />
            </span>
            <div className="min-w-0">
              <p className="font-display text-base font-semibold text-on-surface">
                {t('onb.invitedTo', { family: i.family_name })}
              </p>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                {i.invited_by_name
                  ? t('onb.invitedBy', { name: i.invited_by_name })
                  : t('onb.invitedPlain')}
              </p>
            </div>
          </div>
          <Button
            className="w-full"
            disabled={accept.isPending}
            onClick={() => void acceptNow(i.code)}
          >
            <Check size={16} /> {t('onb.joinNow')}
          </Button>
        </Card>
      ))}

      {error && <p className="text-sm text-error">{error}</p>}

      <div className="space-y-2.5">
        <Choice
          icon={<Home size={19} />}
          title={t('onb.create')}
          body={t('onb.createHint')}
          onClick={onCreate}
          primary
        />
        <Choice
          icon={<UserPlus size={19} />}
          title={t('onb.join')}
          body={t('onb.joinHint')}
          onClick={onJoin}
        />
      </div>

      <button onClick={onPrivacy} className="text-center text-xs font-medium text-primary underline">
        {t('privacy.read')}
      </button>
    </>
  )
}

/** Three of the app's own pictures: what the diary looks like once it is full. */
function Collage() {
  const shots = [
    pictureFor('recipe', 'puree'),
    pictureFor('meal', 'breakfast'),
    pictureFor('recipe', 'finger-food'),
  ].filter(Boolean) as string[]
  if (shots.length < 3) return null
  return (
    <div className="grid h-44 shrink-0 grid-cols-3 gap-1.5">
      <img src={shots[0]} alt="" className="col-span-2 h-44 w-full rounded-l-2xl object-cover" />
      <div className="flex h-44 flex-col gap-1.5">
        <img src={shots[1]} alt="" className="h-0 min-h-0 w-full flex-1 rounded-tr-2xl object-cover" />
        <img src={shots[2]} alt="" className="h-0 min-h-0 w-full flex-1 rounded-br-2xl object-cover" />
      </div>
    </div>
  )
}

function Choice({
  icon, title, body, onClick, primary,
}: {
  icon: React.ReactNode
  title: string
  body: string
  onClick: () => void
  primary?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg p-4 text-left shadow-card ring-1',
        'transition-colors duration-150 ease-state',
        primary
          ? 'bg-primary-container ring-primary/30 hover:bg-primary-container/80'
          : 'bg-surface ring-outline-variant hover:bg-surface-variant',
      )}
    >
      <span
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
          primary ? 'bg-primary text-on-primary' : 'bg-surface-variant text-on-surface-variant',
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-base font-semibold text-on-surface">{title}</span>
        <span className="mt-0.5 block text-xs text-on-surface-variant">{body}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-muted" />
    </button>
  )
}

function Steps({ of, at }: { of: number; at: number }) {
  return (
    <div className="flex justify-center gap-1.5">
      {Array.from({ length: of }, (_, i) => (
        <span
          key={i}
          className={cn('h-1.5 rounded-full transition-all duration-200',
            i === at ? 'w-5 bg-primary' : 'w-1.5 bg-outline-variant')}
        />
      ))}
    </div>
  )
}

/* ----------------------------------------------------------------- create */

function CreateFamily({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const { t, lang } = useI18n()
  const create = useCreateFamily()
  const [family, setFamily] = useState('')
  const [baby, setBaby] = useState('')
  const [birth, setBirth] = useState('')
  const [error, setError] = useState<string | null>(null)

  const ready = family.trim().length > 1 && baby.trim().length > 0

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await create.mutateAsync({
        familyName: family.trim(),
        babyName: baby.trim(),
        birthDate: birth || null,
        lang,
      })
      onDone()
    } catch (err) {
      setError(t(familyErrorKey(err)))
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-5">
      <Steps of={2} at={0} />
      <div>
        <h1 className="font-display text-display leading-tight text-on-surface">{t('onb.createTitle')}</h1>
        <p className="mt-2 text-sm text-on-surface-variant">{t('onb.createBody')}</p>
      </div>

      <Card className="space-y-4 p-4">
        <Field label={t('onb.familyName')} hint={t('onb.familyNameHint')}>
          <Input
            value={family}
            onChange={(e) => setFamily(e.target.value)}
            placeholder={t('onb.familyNamePlaceholder')}
            autoFocus
          />
        </Field>
        <Field label={t('onb.babyName')}>
          <Input value={baby} onChange={(e) => setBaby(e.target.value)} />
        </Field>
        <Field label={t('onb.birthDate')} hint={t('onb.birthDateHint')}>
          <Input
            type="date"
            value={birth}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setBirth(e.target.value)}
          />
        </Field>
      </Card>

      {error && <p className="text-sm text-error">{error}</p>}

      <div className="mt-auto space-y-2">
        <Button type="submit" className="w-full" disabled={!ready || create.isPending}>
          {create.isPending ? t('onb.creating') : t('onb.createCta')}
        </Button>
        <Button type="button" variant="ghost" className="w-full" onClick={onBack}>
          {t('common.back')}
        </Button>
      </div>
    </form>
  )
}

/* --------------------------------------------------------- first invitation */

function InviteFirst({ onDone }: { onDone: () => void }) {
  const { t } = useI18n()
  const invite = useInviteMember()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const row = await invite.mutateAsync(email.trim())
      setCode(row.code)
    } catch (err) {
      setError(t(familyErrorKey(err)))
    }
  }

  if (code) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <Steps of={2} at={1} />
        <div>
          <h1 className="font-display text-display leading-tight text-on-surface">{t('onb.codeTitle')}</h1>
          <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
            {t('onb.codeBody', { email })}
          </p>
        </div>
        <CodeCard code={code} />
        <div className="mt-auto space-y-2">
          <Button className="w-full" onClick={onDone}>{t('onb.enter')}</Button>
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => { setCode(null); setEmail('') }}
          >
            {t('onb.inviteAnother')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-5">
      <Steps of={2} at={1} />
      <div>
        <h1 className="font-display text-display leading-tight text-on-surface">{t('onb.inviteTitle')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{t('onb.inviteBody')}</p>
      </div>

      <Card className="p-4">
        <Field label={t('onb.inviteEmail')} hint={t('onb.inviteEmailHint')}>
          <Input
            type="email"
            inputMode="email"
            autoCapitalize="none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@correo.com"
            autoFocus
          />
        </Field>
      </Card>

      {error && <p className="text-sm text-error">{error}</p>}

      <div className="mt-auto space-y-2">
        <Button type="submit" className="w-full" disabled={!email.includes('@') || invite.isPending}>
          <UserPlus size={16} /> {t('onb.inviteCta')}
        </Button>
        <Button type="button" variant="ghost" className="w-full" onClick={onDone}>
          {t('onb.later')}
        </Button>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------- join */

function JoinFamily({ onBack }: { onBack: () => void }) {
  const { t } = useI18n()
  const { refreshProfile } = useAuth()
  const peek = usePeekInvitation()
  const accept = useAcceptInvitation()
  const [code, setCode] = useState('')
  const [preview, setPreview] = useState<InvitationPreview | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function check(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      setPreview(await peek.mutateAsync(code))
    } catch (err) {
      setError(t(familyErrorKey(err)))
    }
  }

  async function join() {
    setError(null)
    try {
      await accept.mutateAsync(code)
      await refreshProfile()
    } catch (err) {
      setError(t(familyErrorKey(err)))
    }
  }

  if (preview) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        <Steps of={2} at={1} />
        <div>
          <h1 className="font-display text-display leading-tight text-on-surface">{t('onb.confirmTitle')}</h1>
          <p className="mt-2 text-sm text-on-surface-variant">{t('onb.confirmBody')}</p>
        </div>

        <Card className="space-y-3 p-4">
          <Row label={t('onb.rowFamily')} value={preview.family_name} big />
          {preview.baby_name && <Row label={t('onb.rowBaby')} value={preview.baby_name} />}
          {preview.invited_by_name && (
            <Row label={t('onb.rowInvitedBy')} value={preview.invited_by_name} />
          )}
          <Row label={t('onb.rowMembers')} value={String(preview.member_count)} />
        </Card>

        {error && <p className="text-sm text-error">{error}</p>}

        <div className="mt-auto space-y-2">
          <Button className="w-full" disabled={accept.isPending} onClick={() => void join()}>
            <Check size={16} /> {t('onb.confirmCta')}
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => { setPreview(null); setCode('') }}>
            {t('onb.notMine')}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={check} className="flex flex-1 flex-col gap-5">
      <Steps of={2} at={0} />
      <div>
        <h1 className="font-display text-display leading-tight text-on-surface">{t('onb.joinTitle')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{t('onb.joinBody')}</p>
      </div>

      <Card className="p-4">
        <Field label={t('onb.codeLabel')}>
          <Input
            value={code}
            onChange={(e) => setCode(tidyCode(e.target.value))}
            placeholder="ABCD-EFGH"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            className="text-center font-mono text-xl tracking-[0.2em]"
            autoFocus
          />
        </Field>
      </Card>

      {error && <p className="text-sm text-error">{error}</p>}

      <div className="mt-auto space-y-2">
        <Button type="submit" className="w-full" disabled={code.length < 8 || peek.isPending}>
          {t('onb.checkCta')}
        </Button>
        <Button type="button" variant="ghost" className="w-full" onClick={onBack}>
          {t('common.back')}
        </Button>
      </div>
    </form>
  )
}

function Row({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-sm text-on-surface-variant">{label}</span>
      <span className={cn('min-w-0 truncate text-right font-semibold text-on-surface',
        big ? 'font-display text-lg' : 'text-sm')}>
        {value}
      </span>
    </div>
  )
}
