import { useState } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import { useShoppingList, useShoppingMutations } from '@/data/hooks'
import { useI18n } from '@/i18n'
import { Button, Input, Sheet, cn } from './ui'

export function ShoppingSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n()
  const { data: items = [] } = useShoppingList()
  const { add, toggle, remove, clearChecked } = useShoppingMutations()
  const [label, setLabel] = useState('')

  const pending = items.filter((i) => !i.checked).length

  async function submit() {
    const value = label.trim()
    if (!value) return
    setLabel('')
    await add.mutateAsync([{ label: value }])
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('shopping.title')}
      footer={
        <div className="flex gap-2">
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void submit() }}
            placeholder={t('shopping.placeholder')}
          />
          <Button onClick={() => void submit()}><Plus size={17} /></Button>
        </div>
      }
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-on-surface-variant">
          {t('shopping.pending', { n: pending })}
        </span>
        {items.some((i) => i.checked) && (
          <Button size="sm" variant="ghost" onClick={() => void clearChecked.mutateAsync()}>
            {t('shopping.clearChecked')}
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="py-10 text-center text-sm text-on-surface-variant">{t('shopping.empty')}</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-xl bg-surface px-3 py-2.5 ring-1 ring-outline-variant">
              <button
                onClick={() => void toggle.mutateAsync({ id: item.id, checked: !item.checked })}
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md ring-1 transition',
                  item.checked ? 'bg-primary text-on-primary ring-primary' : 'bg-surface text-transparent ring-outline-variant',
                )}
              >
                <Check size={15} strokeWidth={3} />
              </button>
              <span className={cn('min-w-0 flex-1 truncate text-[15px]',
                item.checked ? 'text-on-surface-variant line-through' : 'text-on-surface')}>
                {item.label}
              </span>
              <button
                onClick={() => void remove.mutateAsync(item.id)}
                className="rounded-full p-1 text-muted hover:bg-surface-variant hover:text-error"
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}
