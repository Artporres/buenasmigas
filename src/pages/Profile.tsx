import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, LogOut, Smartphone } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/state/AuthProvider'
import { useBaby, useFamilyId, useUpdateBaby, useUpdateProfile } from '@/data/hooks'
import { useI18n } from '@/i18n'
import type { Lang } from '@/i18n'
import { Button, Card, Chip, Field, Input, SectionTitle, Sheet } from '@/components/ui'
import { Page } from '@/components/Layout'
import { FamilySection } from '@/components/FamilySection'
import { PrivacyNotice } from '@/components/PrivacyNotice'
import { useToast } from '@/components/Toast'

export function Profile() {
  const { t, lang, setLang } = useI18n()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const { profile, signOut } = useAuth()
  const familyId = useFamilyId()
  const { data: baby } = useBaby()
  const updateProfile = useUpdateProfile()
  const updateBaby = useUpdateBaby()

  const { data: family } = useQuery({
    queryKey: ['family', familyId],
    enabled: !!familyId,
    queryFn: async () => {
      const { data } = await supabase.from('families').select('*').eq('id', familyId!).single()
      return data as { id: string; name: string; owner_id: string | null } | null
    },
  })

  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [name, setName] = useState('')
  const [familyName, setFamilyName] = useState('')
  const [babyName, setBabyName] = useState('')
  const [birthDate, setBirthDate] = useState('')

  useEffect(() => { setName(profile?.display_name ?? '') }, [profile])
  useEffect(() => { setFamilyName(family?.name ?? '') }, [family])
  useEffect(() => {
    setBabyName(baby?.name ?? '')
    setBirthDate(baby?.birth_date ?? '')
  }, [baby])

  async function saveAll() {
    if (profile) {
      await updateProfile.mutateAsync({ id: profile.id, display_name: name.trim(), locale: lang })
    }
    if (baby) {
      await updateBaby.mutateAsync({
        id: baby.id, name: babyName.trim() || 'Baby', birth_date: birthDate || null,
      })
    }
    if (family && familyName.trim() && familyName !== family.name) {
      await supabase.from('families').update({ name: familyName.trim() }).eq('id', family.id)
      qc.invalidateQueries({ queryKey: ['family'] })
    }
    toast.show(t('profile.saved'))
  }

  return (
    <Page
      title={t('profile.title')}
      right={
        <button onClick={() => navigate(-1)} className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-on-surface-variant ring-1 ring-outline-variant">
          <ArrowLeft size={18} />
        </button>
      }
    >
      <Card className="space-y-4 p-4">
        <Field label={t('profile.displayName')}>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <div>
          <span className="mb-1 block text-sm font-semibold text-on-surface-variant">{t('profile.language')}</span>
          <div className="flex gap-2">
            {(['es', 'en'] as Lang[]).map((l) => (
              <Chip key={l} active={lang === l} onClick={() => setLang(l)}>
                {l === 'es' ? t('profile.spanish') : t('profile.english')}
              </Chip>
            ))}
          </div>
        </div>
        <p className="text-xs text-on-surface-variant">{profile?.email}</p>
      </Card>

      <section>
        <SectionTitle>{t('profile.baby')}</SectionTitle>
        <Card className="space-y-4 p-4">
          <Field label={t('profile.babyName')}>
            <Input value={babyName} onChange={(e) => setBabyName(e.target.value)} />
          </Field>
          <Field label={t('profile.birthDate')}>
            <Input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          </Field>
        </Card>
      </section>

      <section>
        <SectionTitle>{t('profile.family')}</SectionTitle>
        <Card className="space-y-4 p-4">
          <Field label={t('profile.familyName')}>
            <Input value={familyName} onChange={(e) => setFamilyName(e.target.value)} />
          </Field>
        </Card>
      </section>

      <Button className="w-full" onClick={() => void saveAll()}>{t('common.save')}</Button>

      {familyId && (
        <FamilySection
          familyId={familyId}
          familyName={family?.name ?? ''}
          ownerId={family?.owner_id ?? null}
        />
      )}

      <button
        onClick={() => setPrivacyOpen(true)}
        className="w-full py-1 text-center text-xs font-medium text-primary underline"
      >
        {t('privacy.read')}
      </button>

      <Card className="flex gap-3 p-4">
        <Smartphone size={20} className="shrink-0 text-primary-container0" />
        <div>
          <p className="text-sm font-bold text-on-surface">{t('profile.installTitle')}</p>
          <p className="text-xs text-on-surface-variant">{t('profile.installBody')}</p>
        </div>
      </Card>

      <Button variant="ghost" className="w-full" onClick={() => void signOut()}>
        <LogOut size={16} /> {t('auth.signOut')}
      </Button>

      <Sheet open={privacyOpen} onClose={() => setPrivacyOpen(false)} title={t('privacy.title')}>
        <PrivacyNotice />
      </Sheet>
    </Page>
  )
}
