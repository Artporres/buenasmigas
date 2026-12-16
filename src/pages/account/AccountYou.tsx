/**
 * You: the name the others see, and the language of the app.
 *
 * The language is saved the moment it is tapped, because it has already taken
 * effect by then — a control that changes the screen under a button that says
 * it is still unsaved only teaches people to distrust the button.
 *
 * Which is why it sits in its own card BELOW the save button, not above it.
 * It used to share a card with the name, so the button looked like it owned
 * both, and tapping a language left the button grey: the screen had changed
 * and nothing said whether it had been kept. The button now owns the one
 * field above it, and the language says for itself that it is already saved.
 */
import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useAuth } from '@/state/AuthProvider'
import { tIn, useI18n } from '@/i18n'
import type { Lang } from '@/i18n'
import { useUpdateProfile } from '@/data/hooks'
import { Button, Card, Chip, Field, Input } from '@/components/ui'
import { DangerSheet } from '@/components/family/DangerSheet'
import type { DangerKind } from '@/components/family/DangerSheet'
import { useToast } from '@/components/Toast'
import { AccountPage } from './AccountPage'

export function AccountYou() {
  const { t, lang, setLang } = useI18n()
  const toast = useToast()
  const { profile } = useAuth()
  const updateProfile = useUpdateProfile()

  const [name, setName] = useState('')
  const [danger, setDanger] = useState<DangerKind>(null)

  useEffect(() => { setName(profile?.display_name ?? '') }, [profile])

  const dirty = !!profile && name.trim() !== profile.display_name && name.trim() !== ''

  async function save() {
    if (!profile) return
    await updateProfile.mutateAsync({ id: profile.id, display_name: name.trim() })
    toast.show(t('profile.saved'))
  }

  async function chooseLang(l: Lang) {
    const previous = lang
    setLang(l)
    if (!profile) return
    try {
      await updateProfile.mutateAsync({ id: profile.id, locale: l })
      toast.show(tIn(l, 'profile.saved'))
    } catch {
      // The screen had already switched, so leaving it switched would be a
      // lie: the profile still holds the old language and the next device to
      // open the app would read that one.
      setLang(previous)
      toast.show(t('common.error'))
    }
  }

  return (
    <AccountPage title={t('account.you')}>
      <Card className="space-y-4 p-4">
        <Field label={t('profile.displayName')} hint={t('account.displayNameHint')}>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
      </Card>

      <Button
        className="w-full"
        disabled={!dirty || updateProfile.isPending}
        onClick={() => void save()}
      >
        {t('common.save')}
      </Button>

      <Card className="p-4">
        <span className="mb-1 block text-sm font-medium text-on-surface-variant">
          {t('profile.language')}
        </span>
        <div className="flex gap-2">
          {(['es', 'en'] as Lang[]).map((l) => (
            <Chip key={l} active={lang === l} onClick={() => void chooseLang(l)}>
              {l === 'es' ? t('profile.spanish') : t('profile.english')}
            </Chip>
          ))}
        </div>
        <span className="mt-2 block text-xs text-on-surface-variant">
          {t('account.languageHint')}
        </span>
      </Card>

      <div className="space-y-2 pt-4">
        <Button variant="danger" className="w-full" onClick={() => setDanger('account')}>
          <Trash2 size={16} /> {t('profile.deleteAccount')}
        </Button>
        <p className="px-1 text-center text-xs text-on-surface-variant">
          {t('profile.deleteAccountHint')}
        </p>
      </div>

      <DangerSheet kind={danger} onClose={() => setDanger(null)} />
    </AccountPage>
  )
}
