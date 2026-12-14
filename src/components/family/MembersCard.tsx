/** Who is in the family, and — for whoever created it — how to take someone out. */
import { Crown, UserMinus } from 'lucide-react'
import { useAuth } from '@/state/AuthProvider'
import { useI18n } from '@/i18n'
import { useFamilyMembers } from '@/data/hooks'
import { familyErrorKey, useRemoveMember } from '@/data/family'
import { Card } from '@/components/ui'
import { useToast } from '@/components/Toast'

export function MembersCard({ ownerId }: { ownerId: string | null }) {
  const { t } = useI18n()
  const toast = useToast()
  const { profile } = useAuth()
  const { data: members = [] } = useFamilyMembers()
  const removeMember = useRemoveMember()

  const isOwner = ownerId === profile?.id

  async function confirmRemove(id: string, name: string) {
    if (!window.confirm(t('profile.removeConfirm', { name }))) return
    try {
      await removeMember.mutateAsync(id)
      toast.show(t('profile.saved'))
    } catch (e) {
      toast.show(t(familyErrorKey(e)))
    }
  }

  return (
    <Card className="p-4">
      <ul className="space-y-1.5">
        {members.map((m) => (
          <li key={m.id} className="flex items-center gap-2.5 rounded-xl bg-surface-variant px-3 py-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary">
              {(m.display_name || '?').charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-on-surface">{m.display_name}</span>
                {m.id === ownerId && (
                  <Crown size={13} className="shrink-0 text-secondary" aria-label={t('profile.owner')} />
                )}
                {m.id === profile?.id && (
                  <span className="shrink-0 rounded-full bg-primary-container px-1.5 text-[10px] font-bold text-on-primary-container">
                    {t('profile.you')}
                  </span>
                )}
              </span>
              <span className="block truncate text-[11px] text-on-surface-variant">{m.email}</span>
            </span>
            {isOwner && m.id !== profile?.id && (
              <button
                onClick={() => void confirmRemove(m.id, m.display_name)}
                aria-label={t('profile.removeMember')}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface"
              >
                <UserMinus size={15} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}
