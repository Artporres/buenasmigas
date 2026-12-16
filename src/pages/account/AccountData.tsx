/**
 * What the app keeps, and how to take it with you. The download sits above
 * the notice on purpose: leaving should never mean losing the diary, and the
 * answer to "what do you have about us?" is a file, not a paragraph.
 */
import { useState } from 'react'
import { Download } from 'lucide-react'
import { useI18n } from '@/i18n'
import { useFamily, useFamilyId } from '@/data/hooks'
import { exportFamilyData } from '@/data/family'
import { Card, SectionTitle, Spinner } from '@/components/ui'
import { PrivacyNotice } from '@/components/PrivacyNotice'
import { useToast } from '@/components/Toast'
import { AccountPage } from './AccountPage'

export function AccountData() {
  const { t } = useI18n()
  const toast = useToast()
  const familyId = useFamilyId()
  const { data: family } = useFamily()
  const [busy, setBusy] = useState(false)

  async function download() {
    if (!familyId || busy) return
    setBusy(true)
    try {
      await exportFamilyData(familyId, family?.name ?? 'Buenas Migas')
    } catch {
      toast.show(t('common.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AccountPage title={t('account.data')}>
      <Card className="p-4">
        <button
          onClick={() => void download()}
          disabled={busy}
          className="flex w-full items-center gap-3 text-left disabled:opacity-50"
        >
          {busy
            ? <Spinner className="h-[18px] w-[18px] shrink-0" />
            : <Download size={18} className="shrink-0 text-primary" />}
          <span>
            <span className="block text-sm font-semibold text-on-surface">{t('profile.export')}</span>
            <span className="block text-xs text-on-surface-variant">{t('profile.exportHint')}</span>
          </span>
        </button>
      </Card>

      <section>
        <SectionTitle>{t('privacy.title')}</SectionTitle>
        <Card className="p-4">
          <PrivacyNotice />
        </Card>
      </section>
    </AccountPage>
  )
}
