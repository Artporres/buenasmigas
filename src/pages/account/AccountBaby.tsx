/**
 * The children. Shared data, not a setting of yours: a name changed here
 * changes for everyone in the family.
 *
 * Four at most. Not a technical limit — a shared diary stops being one
 * somewhere, and the database holds the same ceiling so the answer is the
 * same wherever it is asked.
 *
 * Deleting is the one thing on this screen that cannot be undone: a child's
 * meals, reactions and food history go with them. It asks first, by name.
 */
import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useI18n } from '@/i18n'
import { useAddBaby, useBabies, useDeleteBaby, useUpdateBaby } from '@/data/hooks'
import { ageInMonths } from '@/lib/format'
import { Button, Card, Field, Input, Sheet, Spinner } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { AccountPage } from './AccountPage'
import type { Baby } from '@/lib/types'

const MAX_BABIES = 4

export function AccountBaby() {
  const { t } = useI18n()
  const { data: babies, isLoading } = useBabies()
  const [editing, setEditing] = useState<Baby | 'new' | null>(null)

  return (
    <AccountPage title={t('account.baby')}>
      {isLoading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : (
        <>
          <Card className="divide-y divide-outline-variant overflow-hidden">
            {babies.map((b) => {
              const months = ageInMonths(b.birth_date)
              return (
                <button
                  key={b.id}
                  onClick={() => setEditing(b)}
                  className="flex w-full items-center gap-3 p-4 text-left transition-colors duration-150 ease-state hover:bg-surface-variant"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-sm font-bold text-primary">
                    {(b.name || '?').charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-on-surface">{b.name}</span>
                    <span className="block text-xs text-on-surface-variant">
                      {months === null ? t('profile.noBirthDate') : t('home.ageMonths', { n: months })}
                    </span>
                  </span>
                </button>
              )
            })}
          </Card>

          {babies.length < MAX_BABIES ? (
            <Button variant="ghost" className="w-full" onClick={() => setEditing('new')}>
              <Plus size={16} /> {t('account.addBaby')}
            </Button>
          ) : (
            <p className="px-1 text-xs text-on-surface-variant">
              {t('account.babyLimit', { n: MAX_BABIES })}
            </p>
          )}

          <p className="px-1 text-xs text-on-surface-variant">{t('account.sharedNote')}</p>
        </>
      )}

      <BabySheet
        baby={editing}
        onClose={() => setEditing(null)}
        canDelete={babies.length > 1}
      />
    </AccountPage>
  )
}

function BabySheet({
  baby, onClose, canDelete,
}: {
  baby: Baby | 'new' | null
  onClose: () => void
  canDelete: boolean
}) {
  const { t } = useI18n()
  const toast = useToast()
  const addBaby = useAddBaby()
  const updateBaby = useUpdateBaby()
  const deleteBaby = useDeleteBaby()

  const existing = baby && baby !== 'new' ? baby : null
  const [name, setName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    setName(existing?.name ?? '')
    setBirthDate(existing?.birth_date ?? '')
    setConfirming(false)
  }, [baby, existing])

  const months = ageInMonths(birthDate || null)
  const busy = addBaby.isPending || updateBaby.isPending || deleteBaby.isPending

  async function save() {
    const clean = name.trim()
    if (!clean) return
    try {
      if (existing) {
        await updateBaby.mutateAsync({
          id: existing.id, name: clean, birth_date: birthDate || null,
        })
      } else {
        await addBaby.mutateAsync({ name: clean, birth_date: birthDate || null })
      }
      toast.show(t('profile.saved'))
      onClose()
    } catch (e) {
      // The ceiling is the database's, so it answers even if this screen is
      // out of date — somebody else may have added a child a minute ago.
      const tooMany = e instanceof Error && e.message.includes('too_many_babies')
      toast.show(tooMany ? t('account.babyLimit', { n: MAX_BABIES }) : t('common.error'))
    }
  }

  async function remove() {
    if (!existing) return
    await deleteBaby.mutateAsync(existing.id)
    toast.show(t('account.babyDeleted', { name: existing.name }))
    onClose()
  }

  return (
    <Sheet
      open={!!baby}
      onClose={onClose}
      title={existing ? existing.name : t('account.addBaby')}
      footer={
        <Button className="w-full" disabled={!name.trim() || busy} onClick={() => void save()}>
          {t('common.save')}
        </Button>
      }
    >
      <div className="space-y-4">
        <Field label={t('profile.babyName')}>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field
          label={t('profile.birthDate')}
          hint={months === null ? undefined : t('home.ageMonths', { n: months })}
        >
          <Input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
        </Field>

        {existing && canDelete && (
          <div className="border-t border-outline-variant pt-4">
            {confirming ? (
              <div className="space-y-3">
                <p className="text-sm text-on-surface">
                  {t('account.deleteBabyConfirm', { name: existing.name })}
                </p>
                <div className="flex gap-2">
                  <Button variant="ghost" className="flex-1" onClick={() => setConfirming(false)}>
                    {t('common.cancel')}
                  </Button>
                  <Button variant="danger" className="flex-1" disabled={busy} onClick={() => void remove()}>
                    {t('common.delete')}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <button
                  onClick={() => setConfirming(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium text-error transition-colors duration-150 ease-state hover:bg-error-container"
                >
                  <Trash2 size={16} /> {t('account.deleteBaby')}
                </button>
                <p className="mt-2 text-center text-xs text-on-surface-variant">
                  {t('account.deleteBabyHint')}
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </Sheet>
  )
}
