import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, ChefHat, Pencil, Plus, ShoppingBasket, Trash2, Utensils,
} from 'lucide-react'
import {
  useAddConsumption, useAddReaction, useConsumptions, useDeleteConsumption, useDeleteFood,
  useDeleteReaction, useFamilyMembers, useFood, useMealsForFood, useReactions,
  useRecipesForFood, useSetFoodStatus, useShoppingMutations,
} from '@/data/hooks'
import { foodDescription, foodName, useI18n } from '@/i18n'
import type { FoodStatus } from '@/lib/types'
import {
  CATEGORY_EMOJI, FOOD_STATUSES, MEAL_EMOJI, PREPARATIONS, SEVERITIES, SYMPTOMS, TEXTURES,
} from '@/lib/constants'
import { fmtDate, toISODate } from '@/lib/format'
import { Badge, Button, Card, Chip, Field, SectionTitle, Select, Sheet, Spinner, Textarea, Input } from '@/components/ui'
import { Page } from '@/components/Layout'
import { BabyBar } from '@/components/BabyBar'
import { FoodAvatar, StatusBadge } from '@/components/FoodPicker'
import { Photo, usePhotoUrl } from '@/components/Photo'
import { FoodSheet } from '@/components/FoodSheet'
import { PhotoInput } from '@/components/PhotoInput'
import { pictureFor } from '@/lib/images'
import { useToast } from '@/components/Toast'

export function FoodDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t, lang } = useI18n()
  const toast = useToast()

  const { data: food, isLoading } = useFood(id)
  const { data: consumptions = [] } = useConsumptions(id)
  const { data: reactions = [] } = useReactions(id)
  const { data: recipes = [] } = useRecipesForFood(id)
  const { data: meals = [] } = useMealsForFood(id)
  const { data: members = [] } = useFamilyMembers()

  const setStatus = useSetFoodStatus()
  const deleteFood = useDeleteFood()
  const delConsumption = useDeleteConsumption()
  const delReaction = useDeleteReaction()
  const { add: addShopping } = useShoppingMutations()

  const [editOpen, setEditOpen] = useState(false)
  const [consumptionOpen, setConsumptionOpen] = useState(false)
  const [reactionOpen, setReactionOpen] = useState(false)

  const who = (uid: string | null) => members.find((m) => m.id === uid)?.display_name

  // The wide header only earns its space with a picture of this very food:
  // the group picture would say nothing here. Asked for before the early
  // return below, because a hook cannot be skipped on a later render.
  const ownPhoto = usePhotoUrl(food?.image_url)

  if (isLoading || !food) return <Page title=""><Spinner /></Page>

  const hero = ownPhoto ?? pictureFor('food', food.name_en)
  const note = foodDescription(food, lang)

  return (
    <Page
      title={foodName(food, lang)}
      below={<BabyBar />}
      subtitle={`${CATEGORY_EMOJI[food.category]} ${t('category.' + food.category)}`}
      right={
        <div className="flex gap-1.5">
          <button onClick={() => navigate(-1)} className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-on-surface-variant ring-1 ring-outline-variant">
            <ArrowLeft size={18} />
          </button>
          <button onClick={() => setEditOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-on-surface-variant ring-1 ring-outline-variant">
            <Pencil size={17} />
          </button>
        </div>
      }
    >
      <Card className="overflow-hidden">
        {hero && <img src={hero} alt="" className="h-40 w-full object-cover" />}
        <div className="space-y-3 p-4">
          <div className="flex items-center gap-3">
            {!hero && <FoodAvatar food={food} size={48} />}
            <div className="min-w-0 flex-1">
              <StatusBadge status={food.status} />
              {note && <p className="mt-1.5 text-sm text-on-surface-variant">{note}</p>}
            </div>
          </div>

          {food.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {food.tags.map((x) => (
                <Badge key={x} className="bg-surface-variant text-on-surface-variant ring-outline-variant">{t('tag.' + x)}</Badge>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-surface-variant px-3 py-2">
              <div className="text-[11px] font-medium text-on-surface-variant">{t('food.firstIntroduced')}</div>
              <div className="font-semibold text-on-surface">
                {food.first_introduced_at ? fmtDate(food.first_introduced_at, lang) : t('food.notYet')}
              </div>
              {food.introduced_by && (
                <div className="text-[11px] text-on-surface-variant">{t('common.by', { name: who(food.introduced_by) ?? '' })}</div>
              )}
            </div>
            <div className="rounded-xl bg-surface-variant px-3 py-2">
              <div className="text-[11px] font-medium text-on-surface-variant">{t('food.lastConsumed')}</div>
              <div className="font-semibold text-on-surface">
                {food.last_consumed_at ? fmtDate(food.last_consumed_at, lang) : t('food.notYet')}
              </div>
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-on-surface-variant">{t('food.markAs')}</span>
            <div className="flex flex-wrap gap-1.5">
              {FOOD_STATUSES.map((s) => (
                <Chip
                  key={s}
                  active={food.status === s}
                  onClick={() => void setStatus.mutateAsync({ id: food.id, status: s as FoodStatus })}
                >
                  {t('status.' + s)}
                </Chip>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" variant="secondary" onClick={() => setConsumptionOpen(true)}>
              <Plus size={15} /> {t('food.addConsumption')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                await addShopping.mutateAsync([{ label: foodName(food, lang), food_id: food.id }])
                toast.show(t('food.addedToShopping'))
              }}
            >
              <ShoppingBasket size={15} /> {t('home.shoppingList')}
            </Button>
            {food.is_custom && (
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  if (!confirm(t('common.confirmDelete'))) return
                  await deleteFood.mutateAsync(food.id)
                  navigate('/foods')
                }}
              >
                <Trash2 size={15} />
              </Button>
            )}
          </div>
        </div>
      </Card>

      <section>
        <SectionTitle
          action={
            <Button size="sm" variant="ghost" onClick={() => setConsumptionOpen(true)}>
              <Plus size={15} />
            </Button>
          }
        >
          {t('food.consumptionHistory')}
        </SectionTitle>
        {consumptions.length === 0 ? (
          <Card className="px-4 py-5 text-center text-sm text-on-surface-variant">{t('food.noConsumptions')}</Card>
        ) : (
          <ul className="space-y-1.5">
            {consumptions.map((c) => (
              <li key={c.id} className="flex items-start gap-3 rounded-2xl bg-surface px-3 py-2.5 ring-1 ring-outline-variant">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-on-surface">{fmtDate(c.date, lang)}</div>
                  <div className="text-xs text-on-surface-variant">
                    {[c.preparation && t('prep.' + c.preparation), c.texture && t('texture.' + c.texture)]
                      .filter(Boolean).join(' · ')}
                  </div>
                  {c.notes && <p className="mt-0.5 text-sm text-on-surface-variant">{c.notes}</p>}
                  {c.created_by && (
                    <div className="text-[11px] text-on-surface-variant">{t('common.by', { name: who(c.created_by) ?? '' })}</div>
                  )}
                </div>
                <button
                  onClick={() => void delConsumption.mutateAsync(c.id)}
                  className="rounded-full p-1 text-muted hover:bg-surface-variant hover:text-error"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle
          action={
            <Button size="sm" variant="ghost" onClick={() => setReactionOpen(true)}>
              <Plus size={15} />
            </Button>
          }
        >
          {t('food.reactions')}
        </SectionTitle>
        <div className="mb-2 flex gap-2 rounded-2xl bg-warning-container px-3 py-2.5 text-xs text-on-warning-container ring-1 ring-warning-container">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <p>{t('food.disclaimer')}</p>
        </div>
        {reactions.length === 0 ? (
          <Card className="px-4 py-5 text-center text-sm text-on-surface-variant">{t('food.noReactions')}</Card>
        ) : (
          <ul className="space-y-1.5">
            {reactions.map((r) => (
              <li key={r.id} className="rounded-2xl bg-surface p-3 ring-1 ring-outline-variant">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-on-surface">
                      {fmtDate(r.occurred_at, lang, "d MMM yyyy · HH:mm")}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {r.symptoms.map((s) => (
                        <Badge key={s} className="bg-warning-container text-on-warning-container ring-warning-container">{t('symptom.' + s)}</Badge>
                      ))}
                      {r.severity && (
                        <Badge className="bg-surface-variant text-on-surface-variant ring-outline-variant">{t('severity.' + r.severity)}</Badge>
                      )}
                    </div>
                    {r.notes && <p className="mt-1.5 text-sm text-on-surface-variant">{r.notes}</p>}
                    {r.created_by && (
                      <div className="mt-0.5 text-[11px] text-on-surface-variant">{t('common.by', { name: who(r.created_by) ?? '' })}</div>
                    )}
                  </div>
                  <button
                    onClick={() => void delReaction.mutateAsync(r.id)}
                    className="rounded-full p-1 text-muted hover:bg-surface-variant hover:text-error"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <Photo path={r.photo_url} className="mt-2 h-32 w-full rounded-xl object-cover" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle>{t('food.usedIn')}</SectionTitle>
        {recipes.length === 0 && meals.length === 0 ? (
          <Card className="px-4 py-5 text-center text-sm text-on-surface-variant">{t('food.notUsed')}</Card>
        ) : (
          <div className="space-y-1.5">
            {recipes.map((r) => (
              <Link key={r.id} to={'/recipes/' + r.id}
                className="flex items-center gap-2.5 rounded-2xl bg-surface px-3 py-2.5 ring-1 ring-outline-variant">
                <ChefHat size={17} className="text-on-primary-container" />
                <span className="flex-1 truncate text-sm font-semibold text-on-surface">{r.name}</span>
              </Link>
            ))}
            {meals.map((m) => (
              <div key={m.id} className="flex items-center gap-2.5 rounded-2xl bg-surface px-3 py-2.5 ring-1 ring-outline-variant">
                <Utensils size={16} className="text-on-secondary-container" />
                <span className="flex-1 truncate text-sm font-semibold text-on-surface">
                  {MEAL_EMOJI[m.meal_type]} {m.name || t('meal.' + m.meal_type)}
                </span>
                <span className="text-xs text-on-surface-variant">{fmtDate(m.date, lang, 'd MMM')}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <FoodSheet open={editOpen} onClose={() => setEditOpen(false)} food={food} />
      <ConsumptionSheet open={consumptionOpen} onClose={() => setConsumptionOpen(false)} foodId={food.id} />
      <ReactionSheet open={reactionOpen} onClose={() => setReactionOpen(false)} foodId={food.id} />
    </Page>
  )
}

function ConsumptionSheet({ open, onClose, foodId }: { open: boolean; onClose: () => void; foodId: string }) {
  const { t } = useI18n()
  const add = useAddConsumption()
  const [date, setDate] = useState(toISODate(new Date()))
  const [preparation, setPreparation] = useState('')
  const [texture, setTexture] = useState('')
  const [notes, setNotes] = useState('')

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('food.addConsumption')}
      footer={
        <Button
          className="w-full"
          disabled={add.isPending}
          onClick={async () => {
            await add.mutateAsync({
              food_id: foodId, date,
              preparation: preparation || null,
              texture: texture || null,
              notes: notes.trim() || null,
            })
            setNotes('')
            onClose()
          }}
        >
          {add.isPending ? t('common.saving') : t('common.save')}
        </Button>
      }
    >
      <div className="space-y-4">
        <Field label={t('common.date')}>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('food.preparation')}>
            <Select value={preparation} onChange={(e) => setPreparation(e.target.value)}>
              <option value="">—</option>
              {PREPARATIONS.map((x) => <option key={x} value={x}>{t('prep.' + x)}</option>)}
            </Select>
          </Field>
          <Field label={t('food.texture')}>
            <Select value={texture} onChange={(e) => setTexture(e.target.value)}>
              <option value="">—</option>
              {TEXTURES.map((x) => <option key={x} value={x}>{t('texture.' + x)}</option>)}
            </Select>
          </Field>
        </div>
        <Field label={t('food.observations')}>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
    </Sheet>
  )
}

function ReactionSheet({ open, onClose, foodId }: { open: boolean; onClose: () => void; foodId: string }) {
  const { t } = useI18n()
  const add = useAddReaction()
  const [when, setWhen] = useState(() => new Date().toISOString().slice(0, 16))
  const [symptoms, setSymptoms] = useState<string[]>([])
  const [severity, setSeverity] = useState('')
  const [notes, setNotes] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('food.addReaction')}
      footer={
        <Button
          className="w-full"
          disabled={add.isPending}
          onClick={async () => {
            await add.mutateAsync({
              food_id: foodId,
              occurred_at: new Date(when).toISOString(),
              symptoms,
              severity: severity || null,
              notes: notes.trim() || null,
              photo_url: photo,
            })
            setSymptoms([]); setNotes(''); setPhoto(null)
            onClose()
          }}
        >
          {add.isPending ? t('common.saving') : t('common.save')}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex gap-2 rounded-xl bg-warning-container px-3 py-2.5 text-xs text-on-warning-container ring-1 ring-warning-container">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <p>{t('food.disclaimer')}</p>
        </div>
        <Field label={t('food.occurredAt')}>
          <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </Field>
        <div>
          <span className="mb-1 block text-sm font-semibold text-on-surface-variant">{t('food.symptoms')}</span>
          <div className="flex flex-wrap gap-1.5">
            {SYMPTOMS.map((s) => (
              <Chip
                key={s}
                active={symptoms.includes(s)}
                onClick={() => setSymptoms(symptoms.includes(s) ? symptoms.filter((x) => x !== s) : [...symptoms, s])}
              >
                {t('symptom.' + s)}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1 block text-sm font-semibold text-on-surface-variant">{t('food.severity')}</span>
          <div className="flex flex-wrap gap-1.5">
            {SEVERITIES.map((s) => (
              <Chip key={s} active={severity === s} onClick={() => setSeverity(severity === s ? '' : s)}>
                {t('severity.' + s)}
              </Chip>
            ))}
          </div>
        </div>
        <Field label={t('common.notes')}>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <div>
          <span className="mb-1 block text-sm font-semibold text-on-surface-variant">{t('common.photo')}</span>
          <PhotoInput value={photo} onChange={setPhoto} folder="reactions" />
        </div>
      </div>
    </Sheet>
  )
}
