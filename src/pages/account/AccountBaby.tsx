/**
 * The baby. Shared data, not a setting of yours: changing the name here
 * changes it for everyone in the family, and the note under the fields says
 * so rather than leaving it to be discovered.
 */
import { useEffect, useState } from 'react'
import { useI18n } from '@/i18n'
import { useBaby, useUpdateBaby } from '@/data/hooks'
import { ageInMonths } from '@/lib/format'
import { Button, Card, Field, Input, Spinner } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { AccountPage } from './AccountPage'

export function AccountBaby() {
  const { t } = useI18n()
  const toast = useToast()
  const { data: baby, isLoading } = useBaby()
  const updateBaby = useUpdateBaby()

  const [name, setName] = useState('')
  const [birthDate, setBirthDate] = useState('')

  useEffect(() => {
    setName(baby?.name ?? '')
    setBirthDate(baby?.birth_date ?? '')
  }, [baby])

  const months = ageInMonths(birthDate || null)
  const dirty = !!baby && (name.trim() !== baby.name || (birthDate || null) !== baby.birth_date)

  async function save() {
    if (!baby) return
    await updateBaby.mutateAsync({
      id: baby.id,
      name: name.trim() || baby.name,
      birth_date: birthDate || null,
    })
    toast.show(t('profile.saved'))
  }

  return (
    <AccountPage title={t('account.baby')}>
      {isLoading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : (
        <>
          <Card className="space-y-4 p-4">
            <Field label={t('profile.babyName')}>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field
              label={t('profile.birthDate')}
              hint={months === null ? undefined : t('home.ageMonths', { n: months })}
            >
              <Input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
            </Field>
          </Card>

          <p className="px-1 text-xs text-on-surface-variant">{t('account.sharedNote')}</p>

          <Button
            className="w-full"
            disabled={!dirty || updateBaby.isPending}
            onClick={() => void save()}
          >
            {t('common.save')}
          </Button>
        </>
      )}
    </AccountPage>
  )
}
