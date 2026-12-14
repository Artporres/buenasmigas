/**
 * The family, as seen from Profile: who is in it, who has been invited, and
 * the three ways of getting out — leaving, deleting the account, deleting the
 * family. They are kept apart on purpose. Rolling them into one button is how
 * people lose a diary they meant to keep, or keep one they meant to burn.
 */
import { useState } from 'react'
import { Crown, Download, LogOut, Trash2, UserMinus, UserPlus, X } from 'lucide-react'
import { useAuth } from '@/state/AuthProvider'
import { useI18n } from '@/i18n'
import { useFamilyMembers } from '@/data/hooks'
import {
  deleteForever, exportFamilyData, familyErrorKey, useFamilyContents, useFamilyInvitations,
  useInviteMember, useLeaveFamily, useRemoveMember, useRevokeInvitation,
} from '@/data/family'
import { Button, Card, Field, Input, SectionTitle, Sheet } from './ui'
import { CodeCard } from './CodeCard'
import { useToast } from './Toast'

const MEMBER_LIMIT = 6

export function FamilySection({
  familyId, familyName, ownerId,
}: {
  familyId: string
  familyName: string
  ownerId: string | null
}) {
  const { t } = useI18n()
  const toast = useToast()
  const { profile, refreshProfile, signOut } = useAuth()
  const { data: members = [] } = useFamilyMembers()
  const { data: invitations = [] } = useFamilyInvitations(familyId)
  const { data: contents } = useFamilyContents(familyId)
  const revoke = useRevokeInvitation()
  const removeMember = useRemoveMember()
  const leave = useLeaveFamily()

  const [inviteOpen, setInviteOpen] = useState(false)
  const [danger, setDanger] = useState<'leave' | 'account' | 'family' | null>(null)

  const isOwner = ownerId === profile?.id
  const full = members.length + invitations.length >= MEMBER_LIMIT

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
    <>
      <section>
        <SectionTitle>{t('profile.members')}</SectionTitle>
        <Card className="space-y-2 p-4">
          <ul className="space-y-1.5">
            {members.map((m) => (
              <li key={m.id} className="flex items-center gap-2.5 rounded-xl bg-surface-variant px-3 py-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary">
                  {(m.display_name || '?').charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-on-surface">{m.display_name}</span>
                    {m.id === ownerId && <Crown size={13} className="shrink-0 text-secondary" aria-label={t('profile.owner')} />}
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
      </section>

      <section>
        <SectionTitle>{t('profile.invitations')}</SectionTitle>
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
      </section>

      <section>
        <SectionTitle>{t('profile.yourData')}</SectionTitle>
        <Card className="space-y-3 p-4">
          <button
            onClick={() => void exportFamilyData(familyId, familyName)}
            className="flex w-full items-center gap-3 text-left"
          >
            <Download size={18} className="shrink-0 text-primary" />
            <span>
              <span className="block text-sm font-semibold text-on-surface">{t('profile.export')}</span>
              <span className="block text-xs text-on-surface-variant">{t('profile.exportHint')}</span>
            </span>
          </button>
        </Card>
      </section>

      <div className="space-y-2">
        {members.length > 1 && (
          <Button variant="danger" className="w-full" onClick={() => setDanger('leave')}>
            <LogOut size={16} /> {t('profile.leave')}
          </Button>
        )}
        <Button variant="danger" className="w-full" onClick={() => setDanger('account')}>
          <Trash2 size={16} /> {t('profile.deleteAccount')}
        </Button>
        {isOwner && (
          <Button variant="danger" className="w-full" onClick={() => setDanger('family')}>
            <Trash2 size={16} /> {t('profile.deleteFamily')}
          </Button>
        )}
      </div>

      <InviteSheet open={inviteOpen} onClose={() => setInviteOpen(false)} />

      <DangerSheet
        kind={danger}
        onClose={() => setDanger(null)}
        familyName={familyName}
        members={members.length}
        counts={
          contents
            ? t('profile.deleteCounts', {
                meals: String(contents.meals),
                recipes: String(contents.recipes),
                photos: String(contents.photos),
              })
            : ''
        }
        onLeave={async () => {
          await leave.mutateAsync()
          await refreshProfile()
        }}
        onDelete={async (scope) => {
          await deleteForever(scope)
          if (scope === 'account') await signOut()
          else await refreshProfile()
        }}
      />
    </>
  )
}

/* ---------------------------------------------------------------- invite */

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

/* ------------------------------------------------------- the ways out */

function DangerSheet({
  kind, onClose, familyName, members, counts, onLeave, onDelete,
}: {
  kind: 'leave' | 'account' | 'family' | null
  onClose: () => void
  familyName: string
  members: number
  counts: string
  onLeave: () => Promise<void>
  onDelete: (scope: 'account' | 'family') => Promise<void>
}) {
  const { t } = useI18n()
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const word = t('profile.deleteWord')

  function close() {
    setTyped('')
    setError(null)
    onClose()
  }

  async function go() {
    setBusy(true)
    setError(null)
    try {
      if (kind === 'leave') await onLeave()
      else if (kind) await onDelete(kind)
      close()
    } catch (e) {
      setError(t(familyErrorKey(e)))
    } finally {
      setBusy(false)
    }
  }

  const isLeave = kind === 'leave'
  const ready = isLeave || typed.trim().toUpperCase() === word

  return (
    <Sheet
      open={kind !== null}
      onClose={close}
      title={isLeave ? t('profile.leave') : t('profile.deleteTitle')}
      footer={
        <Button variant="danger" className="w-full" disabled={!ready || busy} onClick={() => void go()}>
          {busy
            ? t('profile.deleting')
            : isLeave ? t('profile.leave') : t('profile.deleteCta')}
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-on-surface">
          {kind === 'leave' && t('profile.leaveConfirm', { family: familyName })}
          {kind === 'account' && (members === 1
            ? t('profile.deleteAlone', { counts })
            : members === 2
              ? t('profile.deleteSharedOne')
              : t('profile.deleteShared', { n: String(members - 1) }))}
          {kind === 'family' && (members === 1
            ? t('profile.deleteFamilyAlone', { counts })
            : t('profile.deleteFamilyBody', { n: String(members), counts }))}
        </p>

        {!isLeave && (
          <>
            <p className="text-sm text-on-surface-variant">{t('profile.exportFirst')}</p>
            <Field label={t('profile.deleteType', { word })}>
              <Input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
              />
            </Field>
          </>
        )}

        {error && <p className="text-sm text-error">{error}</p>}
      </div>
    </Sheet>
  )
}
