/**
 * The three ways out — leaving the family, deleting your account, deleting
 * the family — all end here, each one spelling out what it takes with it.
 *
 * They are kept apart on purpose, and each one is offered on the screen it
 * belongs to: rolling them into one button is how people lose a diary they
 * meant to keep, or keep one they meant to burn.
 */
import { useState } from 'react'
import { useAuth } from '@/state/AuthProvider'
import { useI18n } from '@/i18n'
import { useFamily, useFamilyId, useFamilyMembers } from '@/data/hooks'
import {
  deleteForever, familyErrorKey, useFamilyContents, useLeaveFamily,
} from '@/data/family'
import { Button, Field, Input, Sheet } from '@/components/ui'

export type DangerKind = 'leave' | 'account' | 'family' | null

export function DangerSheet({ kind, onClose }: { kind: DangerKind; onClose: () => void }) {
  const { t } = useI18n()
  const { refreshProfile, signOut } = useAuth()
  const familyId = useFamilyId()
  const { data: family } = useFamily()
  const { data: members = [] } = useFamilyMembers()
  const { data: contents } = useFamilyContents(familyId)
  const leave = useLeaveFamily()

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
      if (kind === 'leave') {
        await leave.mutateAsync()
        await refreshProfile()
      } else if (kind) {
        await deleteForever(kind)
        if (kind === 'account') await signOut()
        else await refreshProfile()
      }
      close()
    } catch (e) {
      setError(t(familyErrorKey(e)))
    } finally {
      setBusy(false)
    }
  }

  const isLeave = kind === 'leave'
  const ready = isLeave || typed.trim().toUpperCase() === word
  const counts = contents
    ? t('profile.deleteCounts', {
        meals: String(contents.meals),
        recipes: String(contents.recipes),
        photos: String(contents.photos),
      })
    : ''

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
          {kind === 'leave' && t('profile.leaveConfirm', { family: family?.name ?? '' })}
          {kind === 'account' && (members.length === 1
            ? t('profile.deleteAlone', { counts })
            : members.length === 2
              ? t('profile.deleteSharedOne')
              : t('profile.deleteShared', { n: String(members.length - 1) }))}
          {kind === 'family' && (members.length === 1
            ? t('profile.deleteFamilyAlone', { counts })
            : t('profile.deleteFamilyBody', { n: String(members.length), counts }))}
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
