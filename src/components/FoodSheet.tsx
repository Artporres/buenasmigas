import { useEffect, useState } from 'react'
import { useSaveFood, useSetFoodStatus } from '@/data/hooks'
import type { Food, FoodCategory, FoodStatus } from '@/lib/types'
import { FOOD_CATEGORIES, FOOD_STATUSES, NUTRITION_TAGS } from '@/lib/constants'
import { foodDescription, useI18n } from '@/i18n'
import { pictureFor } from '@/lib/images'
import { Button, Chip, Field, Input, Select, Sheet, Textarea } from './ui'
import { PhotoInput } from './PhotoInput'

export function FoodSheet({
  open, onClose, food,
}: {
  open: boolean
  onClose: () => void
  food?: Food | null
}) {
  const { t, lang } = useI18n()
  const save = useSaveFood()
  const setFoodStatus = useSetFoodStatus()
  const [nameEs, setNameEs] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [category, setCategory] = useState<FoodCategory>('other')
  const [description, setDescription] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [status, setStatus] = useState<FoodStatus>('not_introduced')
  const [image, setImage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setNameEs(food?.name_es ?? '')
    setNameEn(food?.name_en ?? '')
    setCategory(food?.category ?? 'other')
    setDescription(foodDescription(food, lang))
    setTags(food?.tags ?? [])
    setStatus(food?.status ?? 'not_introduced')
    setImage(food?.image_url ?? null)
  }, [open, food, lang])

  async function submit() {
    const es = nameEs.trim()
    const en = nameEn.trim()
    if (!es && !en) return
    setError(null)
    try {
      // The note is written once, in the language they are using. A new food
      // gets it in both columns, so it reads the same whichever language is
      // on; an existing one only changes the language being read, so writing
      // the Spanish note does not wipe the English one of the catalog.
      const note = description.trim() || null
      const notes = food
        ? lang === 'es'
          ? { description_es: note }
          : { description_en: note }
        : { description_es: note, description_en: note }

      const id = await save.mutateAsync({
        id: food?.id,
        name_es: es || en,
        name_en: en || es,
        category,
        ...notes,
        tags,
        image_url: image,
      })
      // A status belongs to a child, not to the food, so it travels apart.
      if (status !== (food?.status ?? 'not_introduced')) {
        await setFoodStatus.mutateAsync({ id, status })
      }
      onClose()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={food ? t('food.edit') : t('food.add')}
      footer={
        <Button className="w-full" onClick={() => void submit()} disabled={save.isPending || setFoodStatus.isPending}>
          {save.isPending || setFoodStatus.isPending ? t('common.saving') : t('common.save')}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('food.nameEs')}>
            <Input value={nameEs} onChange={(e) => setNameEs(e.target.value)} />
          </Field>
          <Field label={t('food.nameEn')}>
            <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
          </Field>
        </div>

        <Field label={t('food.category')}>
          <Select value={category} onChange={(e) => setCategory(e.target.value as FoodCategory)}>
            {FOOD_CATEGORIES.map((c) => (
              <option key={c} value={c} data-image={pictureFor('category', c)}>{t('category.' + c)}</option>
            ))}
          </Select>
        </Field>

        <Field label={t('food.description')}>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
        </Field>

        <div>
          <span className="mb-1 block text-sm font-semibold text-on-surface-variant">{t('food.tags')}</span>
          <div className="flex flex-wrap gap-1.5">
            {NUTRITION_TAGS.map((tag) => (
              <Chip
                key={tag}
                active={tags.includes(tag)}
                onClick={() => setTags(tags.includes(tag) ? tags.filter((x) => x !== tag) : [...tags, tag])}
              >
                {t('tag.' + tag)}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1 block text-sm font-semibold text-on-surface-variant">{t('food.status')}</span>
          <div className="flex flex-wrap gap-1.5">
            {FOOD_STATUSES.map((s) => (
              <Chip key={s} active={status === s} onClick={() => setStatus(s)}>{t('status.' + s)}</Chip>
            ))}
          </div>
          <p className="mt-1 text-xs text-on-surface-variant">{t('food.statusHint')}</p>
        </div>

        <div>
          <span className="mb-1 block text-sm font-semibold text-on-surface-variant">{t('common.photo')}</span>
          <PhotoInput value={image} onChange={setImage} folder="foods" />
        </div>

        {error && <p className="rounded-xl bg-error-container px-3 py-2 text-sm text-error">{error}</p>}
      </div>
    </Sheet>
  )
}
