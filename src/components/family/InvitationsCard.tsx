/**
 * Invitations waiting to be used, and the way to send a new one. The code is
 * shown next to the address it was made for, because that address is the only
 * one it will ever open for.
 */
import { useState } from 'react'
import { UserPlus, X } from 'lucide-react'
import { useI18n } from '@/i18n'
import { useFamilyMembers } from '@/data/hooks'
import {
  familyErrorKey, useFamilyInvitations, useInviteMember, useRevokeInvitation,
} from '@/data/family'
import { Button, Card, Field, Input, Sheet } from '@/components/ui'
import { CodeCard } from '@/components/CodeCard'

const MEMBER_LIMIT = 6

export function InvitationsCard({ familyId }: { familyId: string }) {
  const { t } = useI18n()
  const { data: members = [] } = useFamilyMembers()
  const { data: invitations = [] } = useFamilyInvitations(familyId)
  const revoke = useRevokeInvitation()
  const [inviteOpen, setInviteOpen] = useState(false)

  const full = members.length + invitations.length >= MEMBER_LIMIT

  return (
    <>
      <Card className="space-y-3 p-4">
        {invitations.length === 0 ? (
          <p className="text-sm text-on-surface-variant">{t('profile.inviteNone')}</p>
        ) : (
          <ul className="space-y-1.5">
            {invitations.map((i) => (
              <li key={i.id} className="flex items-center gap-2.5 rounded-xl bg-surface-variant px-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-on-surface">{i.email}</span>
                  <span className="block text-[11px] text-on-surface-variant">
                    {t('profile.invitePending')} · <span className="font-mono">{i.code.slice(0, 4)}-{i.code.slice(4)}</span>
                  </span>
                </span>
                <button
                  onClick={() => void revoke.mutateAsync(i.id)}
                  aria-label={t('profile.inviteRevoke')}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface"
                >
                  <X size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          disabled={full}
          onClick={() => setInviteOpen(true)}
        >
          <UserPlus size={15} /> {t('profile.inviteCta')}
        </Button>
        {full && <p className="text-center text-xs text-on-surface-variant">{t('profile.inviteFull')}</p>}
      </Card>

      <InviteSheet open={inviteOpen} onClose={() => setInviteOpen(false)} />
    </>
  )
}

function InviteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n()
  const invite = useInviteMember()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function close() {
    setEmail('')
    setCode(null)
    setError(null)
    onClose()
  }

  async function submit() {
    setError(null)
    try {
      const row = await invite.mutateAsync(email.trim())
      setCode(row.code)
    } catch (e) {
      setError(t(familyErrorKey(e)))
    }
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={t('profile.inviteCta')}
      footer={
        code ? (
          <Button className="w-full" onClick={close}>{t('common.close')}</Button>
        ) : (
          <Button
            className="w-full"
            disabled={!email.includes('@') || invite.isPending}
            onClick={() => void submit()}
          >
            <UserPlus size={16} /> {t('onb.inviteCta')}
          </Button>
        )
      }
    >
      {code ? (
        <div className="space-y-3">
          <p className="text-sm text-on-surface-variant">{t('onb.codeBody', { email })}</p>
          <CodeCard code={code} />
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-on-surface-variant">{t('onb.inviteBody')}</p>
          <Field label={t('onb.inviteEmail')} hint={t('onb.inviteEmailHint')}>
            <Input
              type="email"
              inputMode="email"
              autoCapitalize="none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@correo.com"
            />
          </Field>
          {error && <p className="text-sm text-error">{error}</p>}
        </div>
      )}
    </Sheet>
  )
}
