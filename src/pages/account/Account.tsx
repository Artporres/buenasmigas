/**
 * The account index. Everything that used to be one long column of cards now
 * lives behind four rows, grouped by what it is rather than by what it looks
 * like: you, the baby, the family, and the data.
 *
 * Nothing here is editable. That is the point: this screen says what exists
 * and where it is, and each change happens next to the thing it changes.
 */
import { Baby, LogOut, ShieldCheck, Smartphone, User, Users } from 'lucide-react'
import { useAuth } from '@/state/AuthProvider'
import { useI18n } from '@/i18n'
import { useFamily } from '@/data/hooks'
import { Button, Card } from '@/components/ui'
import { AccountPage, NavRow } from './AccountPage'

/**
 * Whether we are running from the home screen instead of a browser tab.
 * The card explaining how to install the app is noise to someone who
 * already did, and that is most of the time, since that is the point. iOS
 * Safari never learned the standard question, so it gets asked its own.
 */
function isInstalled() {
  const nav = navigator as Navigator & { standalone?: boolean }
  if (nav.standalone === true) return true
  return ['standalone', 'minimal-ui', 'fullscreen']
    .some((m) => window.matchMedia(`(display-mode: ${m})`).matches)
}

export function Account() {
  const { t } = useI18n()
  const { profile, signOut } = useAuth()
  const { data: family } = useFamily()

  const initial = (profile?.display_name || '?').charAt(0).toUpperCase()
  const installed = isInstalled()

  return (
    <AccountPage title={t('profile.title')} back="/">
      <Card className="flex items-center gap-3 p-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-on-primary">
          {initial}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-display text-title-sm text-on-surface">
            {profile?.display_name}
          </span>
          <span className="block truncate text-xs text-on-surface-variant">{profile?.email}</span>
        </span>
      </Card>

      <Card className="divide-y divide-outline-variant overflow-hidden">
        <NavRow
          to="/profile/you"
          icon={<User size={18} />}
          label={t('account.you')}
          hint={t('account.youHint')}
        />
        <NavRow
          to="/profile/baby"
          icon={<Baby size={18} />}
          label={t('account.baby')}
          hint={t('account.babyHint')}
        />
        <NavRow
          to="/profile/family"
          icon={<Users size={18} />}
          label={t('account.family')}
          hint={family?.name || t('account.familyHint')}
        />
        <NavRow
          to="/profile/data"
          icon={<ShieldCheck size={18} />}
          label={t('account.data')}
          hint={t('account.dataHint')}
        />
      </Card>

      {!installed && (
        <Card className="flex gap-3 p-4">
          <Smartphone size={20} className="shrink-0 text-primary" />
          <div>
            <p className="text-sm font-bold text-on-surface">{t('profile.installTitle')}</p>
            <p className="text-xs text-on-surface-variant">{t('profile.installBody')}</p>
          </div>
        </Card>
      )}

      <Button variant="ghost" className="w-full" onClick={() => void signOut()}>
        <LogOut size={16} /> {t('auth.signOut')}
      </Button>
    </AccountPage>
  )
}
