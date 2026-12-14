/**
 * The family: its name, who is in it, who has been invited, and the two ways
 * of ending it — leaving, or closing it for everyone. Both sit at the foot of
 * this screen, where what they affect is still on view.
 */
import { useEffect, useState } from 'react'
import { LogOut, Trash2 } from 'lucide-react'
import { useAuth } from '@/state/AuthProvider'
import { useI18n } from '@/i18n'
import { useFamily, useFamilyId, useFamilyMembers, useUpdateFamily } from '@/data/hooks'
import { Button, Card, Field, Input, SectionTitle, Spinner } from '@/components/ui'
import { MembersCard } from '@/components/family/MembersCard'
import { InvitationsCard } from '@/components/family/InvitationsCard'
import { DangerSheet } from '@/components/family/DangerSheet'
import type { DangerKind } from '@/components/family/DangerSheet'
import { useToast } from '@/components/Toast'
import { AccountPage } from './AccountPage'

export function AccountFamily() {
  const { t } = useI18n()
  const toast = useToast()
  const { profile } = useAuth()
  const familyId = useFamilyId()
  const { data: family, isLoading } = useFamily()
  const { data: members = [] } = useFamilyMembers()
  const updateFamily = useUpdateFamily()

  const [name, setName] = useState('')
  const [danger, setDanger] = useState<DangerKind>(null)

  useEffect(() => { setName(family?.name ?? '') }, [family])

  const isOwner = !!family && family.owner_id === profile?.id
  const dirty = !!family && name.trim() !== family.name && name.trim() !== ''

  async function save() {
    if (!family) return
    await updateFamily.mutateAsync({ id: family.id, name: name.trim() })
    toast.show(t('profile.saved'))
  }

  if (isLoading || !familyId) {
    return (
      <AccountPage title={t('account.family')}>
        <div className="flex justify-center py-10"><Spinner /></div>
      </AccountPage>
    )
  }

  return (
    <AccountPage title={t('account.family')}>
      <Card className="p-4">
        <Field label={t('profile.familyName')} hint={t('account.familyNameHint')}>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
      </Card>

      <Button
        className="w-full"
        disabled={!dirty || updateFamily.isPending}
        onClick={() => void save()}
      >
        {t('common.save')}
      </Button>

      <section>
        <SectionTitle>{t('profile.members')}</SectionTitle>
        <MembersCard ownerId={family?.owner_id ?? null} />
      </section>

      <section>
        <SectionTitle>{t('profile.invitations')}</SectionTitle>
        <InvitationsCard familyId={familyId} />
      </section>

      <div className="space-y-2 pt-4">
        {members.length > 1 && (
          <>
            <Button variant="danger" className="w-full" onClick={() => setDanger('leave')}>
              <LogOut size={16} /> {t('profile.leave')}
            </Button>
            <p className="px-1 text-center text-xs text-on-surface-variant">
              {t('profile.leaveHint')}
            </p>
          </>
        )}
        {isOwner && (
          <>
            <Button variant="danger" className="mt-4 w-full" onClick={() => setDanger('family')}>
              <Trash2 size={16} /> {t('profile.deleteFamily')}
            </Button>
            <p className="px-1 text-center text-xs text-on-surface-variant">
              {t('profile.deleteFamilyHint')}
            </p>
          </>
        )}
      </div>

      <DangerSheet kind={danger} onClose={() => setDanger(null)} />
    </AccountPage>
  )
}
