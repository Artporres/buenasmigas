import { useState } from 'react'
import { Copy, Share2 } from 'lucide-react'
import { useI18n } from '@/i18n'
import { Button, Card } from './ui'

/** The code, big enough to read out loud, with the two ways of passing it on. */
export function CodeCard({ code }: { code: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const pretty = `${code.slice(0, 4)}-${code.slice(4)}`

  async function copy() {
    await navigator.clipboard.writeText(pretty)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function share() {
    const text = t('onb.shareText', { code: pretty })
    if (navigator.share) await navigator.share({ text }).catch(() => {})
    else await copy()
  }

  return (
    <Card className="space-y-3 p-4">
      <p className="text-center font-mono text-3xl font-bold tracking-[0.2em] text-on-surface">
        {pretty}
      </p>
      <p className="text-center text-xs text-on-surface-variant">{t('onb.codeExpires')}</p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" className="flex-1" onClick={() => void copy()}>
          <Copy size={15} /> {copied ? t('onb.copied') : t('onb.copy')}
        </Button>
        <Button variant="secondary" size="sm" className="flex-1" onClick={() => void share()}>
          <Share2 size={15} /> {t('onb.share')}
        </Button>
      </div>
    </Card>
  )
}
