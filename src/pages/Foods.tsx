import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { useFoods } from '@/data/hooks'
import { foodName, useI18n } from '@/i18n'
import type { FoodCategory, FoodStatus } from '@/lib/types'
import { FOOD_CATEGORIES, FOOD_STATUSES, NUTRITION_TAGS } from '@/lib/constants'
import { Badge, Button, Card, Chip, Input, Spinner, cn } from '@/components/ui'
import { Page } from '@/components/Layout'
import { BabyBar } from '@/components/BabyBar'
import { FoodAvatar, StatusDot, CategoryMark } from '@/components/FoodPicker'
import { FoodSheet } from '@/components/FoodSheet'

export function Foods() {
  const { t, lang } = useI18n()
  const [params, setParams] = useSearchParams()
  const { data: foods = [], isLoading } = useFoods()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<FoodCategory | 'all'>('all')
  const [status, setStatus] = useState<FoodStatus | 'all'>('all')
  const [tag, setTag] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [newOpen, setNewOpen] = useState(false)

  useEffect(() => {
    if (params.get('new')) {
      setNewOpen(true)
      params.delete('new')
      setParams(params, { replace: true })
    }
  }, [params, setParams])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return foods.filter((f) => {
      if (cat !== 'all' && f.category !== cat) return false
      if (status !== 'all' && f.status !== status) return false
      if (tag && !f.tags.includes(tag)) return false
      if (needle && !(f.name_en + ' ' + f.name_es).toLowerCase().includes(needle)) return false
      return true
    })
  }, [foods, q, cat, status, tag])

  // Whether anything is narrowing the list. An empty list means two very
  // different things, and saying the wrong one sends a parent looking for a
  // food that is right there behind a filter they forgot about.
  const filtering = q.trim() !== '' || cat !== 'all' || status !== 'all' || tag !== null

  const introduced = foods.filter((f) => f.status !== 'not_introduced').length
  const pct = foods.length ? Math.round((introduced / foods.length) * 100) : 0

  return (
    <Page
      title={t('food.title')}
      below={<BabyBar />}
      right={
        <Button size="sm" onClick={() => setNewOpen(true)}>
          <Plus size={16} /> {t('common.add')}
        </Button>
      }
    >
      <Card className="p-3">
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="text-sm font-bold text-on-surface">
            {t('food.introduced', { done: introduced, total: foods.length })}
          </span>
          <span className="text-xs font-bold text-primary">{pct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface-variant">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: pct + '%' }} />
        </div>
      </Card>

      <div className="space-y-2">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('food.searchPlaceholder')}
              className="pl-9"
            />
          </div>
          <Button
            variant={showFilters || status !== 'all' || tag ? 'primary' : 'secondary'}
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal size={17} />
          </Button>
        </div>

        <div className="no-bar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip active={cat === 'all'} onClick={() => setCat('all')}>{t('common.all')}</Chip>
          {FOOD_CATEGORIES.map((c) => (
            <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
              <span className="inline-flex items-center gap-1.5">
                <CategoryMark cat={c} size={18} />
                {t('category.' + c)}
              </span>
            </Chip>
          ))}
        </div>

        {showFilters && (
          <Card className="space-y-3 p-3">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-on-surface-variant">{t('food.status')}</span>
              <div className="flex flex-wrap gap-1.5">
                <Chip active={status === 'all'} onClick={() => setStatus('all')}>{t('common.all')}</Chip>
                {FOOD_STATUSES.map((s) => (
                  <Chip key={s} active={status === s} onClick={() => setStatus(s)}>{t('status.' + s)}</Chip>
                ))}
              </div>
            </div>
            <div>
              <span className="mb-1.5 block text-xs font-medium text-on-surface-variant">{t('food.tags')}</span>
              <div className="flex flex-wrap gap-1.5">
                {NUTRITION_TAGS.map((x) => (
                  <Chip key={x} active={tag === x} onClick={() => setTag(tag === x ? null : x)}>
                    {t('tag.' + x)}
                  </Chip>
                ))}
              </div>
            </div>
          </Card>
        )}
      </div>

      {isLoading ? (
        <Spinner />
      ) : (
        <ul className="space-y-1.5">
          {list.map((f) => (
            <li key={f.id}>
              <Link
                to={'/foods/' + f.id}
                className="flex items-center gap-3 rounded-2xl bg-surface px-3 py-2.5 ring-1 ring-outline-variant"
              >
                <FoodAvatar food={f} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[15px] font-bold text-on-surface">{foodName(f, lang)}</span>
                    {f.is_custom && (
                      <Badge className="bg-secondary-container text-on-secondary-container ring-secondary-container">{t('food.customBadge')}</Badge>
                    )}
                  </div>
                  {/*
                    El estado no se encoge. Antes competía con las etiquetas
                    por el ancho y se recortaban todas a la vez: «Bien
                    tolera…», «Grasas saludab…», «Fi…». De las tres cosas,
                    la que hay que poder leer de un vistazo es el estado;
                    las etiquetas están enteras en la ficha, así que aquí va
                    una sola y es ella la que cede el sitio.
                  */}
                  <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <StatusDot status={f.status} />
                    <span className="shrink-0">{t('status.' + f.status)}</span>
                    {f.tags.slice(0, 1).map((x) => (
                      <span key={x} className="truncate rounded-full bg-surface-variant px-1.5 text-[10px] font-semibold text-on-surface-variant">
                        {t('tag.' + x)}
                      </span>
                    ))}
                  </div>
                </div>
                <ChevronRight size={17} className={cn('shrink-0 text-muted')} />
              </Link>
            </li>
          ))}
          {!list.length && (
            <li className="flex flex-col items-center gap-2 py-10 text-center text-sm text-on-surface-variant">
              {filtering ? (
                <>
                  {t('common.noMatches')}
                  <Button size="sm" variant="ghost" onClick={() => {
                    setQ(''); setCat('all'); setStatus('all'); setTag(null)
                  }}>
                    {t('common.clearFilters')}
                  </Button>
                </>
              ) : (
                t('common.empty')
              )}
            </li>
          )}
        </ul>
      )}

      <FoodSheet open={newOpen} onClose={() => setNewOpen(false)} />
    </Page>
  )
}
