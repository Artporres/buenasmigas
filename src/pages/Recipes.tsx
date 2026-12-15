import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Clock3, Heart, Plus, Search } from 'lucide-react'
import { useRecipes } from '@/data/hooks'
import { useI18n } from '@/i18n'
import { RECIPE_CATEGORIES } from '@/lib/constants'
import { Button, Card, Chip, EmptyState, Input, RecipeCover, Spinner, cn } from '@/components/ui'
import { Page } from '@/components/Layout'
import { Photo } from '@/components/Photo'
import { RecipeSheet } from '@/components/RecipeSheet'

export function Recipes() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const { data: recipes = [], isLoading } = useRecipes()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<string | 'all'>('all')
  const [favOnly, setFavOnly] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (params.get('new')) {
      setOpen(true)
      params.delete('new')
      setParams(params, { replace: true })
    }
  }, [params, setParams])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return recipes.filter((r) => {
      if (favOnly && !r.is_favorite) return false
      if (cat !== 'all' && r.category !== cat) return false
      if (needle && !r.name.toLowerCase().includes(needle)) return false
      return true
    })
  }, [recipes, q, cat, favOnly])

  // Same trap as in Foods: with a filter on, an empty grid does not mean
  // there are no recipes, and telling a parent to write their first one
  // when they have eleven is simply wrong.
  const filtering = q.trim() !== '' || cat !== 'all' || favOnly

  return (
    <Page
      title={t('recipe.title')}
      right={<Button size="sm" onClick={() => setOpen(true)}><Plus size={16} /> {t('common.add')}</Button>}
    >
      <div className="space-y-2">
        <div className="relative">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <Input value={q} onChange={(e) => setQ(e.target.value)}
            placeholder={t('recipe.searchPlaceholder')} className="pl-9" />
        </div>
        <div className="no-bar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip active={favOnly} onClick={() => setFavOnly((v) => !v)}>
            <Heart size={12} className={cn('mr-1 inline', favOnly && 'fill-current')} />
            {t('recipe.favorites')}
          </Chip>
          <Chip active={cat === 'all'} onClick={() => setCat('all')}>{t('common.all')}</Chip>
          {RECIPE_CATEGORIES.map((c) => (
            <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{t('rcat.' + c)}</Chip>
          ))}
        </div>
      </div>

      {isLoading ? (
        <Spinner />
      ) : list.length === 0 ? (
        filtering ? (
          <EmptyState title={t('common.noMatches')} action={
            <Button size="sm" variant="ghost" onClick={() => {
              setQ(''); setCat('all'); setFavOnly(false)
            }}>
              {t('common.clearFilters')}
            </Button>
          } />
        ) : (
          <EmptyState title={t('recipe.empty')} action={
            <Button size="sm" onClick={() => setOpen(true)}><Plus size={15} /> {t('recipe.add')}</Button>
          } />
        )
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {list.map((r) => (
            <Link key={r.id} to={'/recipes/' + r.id}>
              <Card className="h-full overflow-hidden">
                {r.photo_url ? (
                  <Photo path={r.photo_url} className="h-28 w-full object-cover" />
                ) : (
                  <RecipeCover category={r.category} className="h-28" />
                )}
                <div className="p-2.5">
                  <div className="flex items-start gap-1">
                    <h3 className="line-clamp-2 flex-1 font-display text-sm font-semibold leading-tight text-on-surface">{r.name}</h3>
                    {r.is_favorite && <Heart size={14} className="shrink-0 fill-secondary text-on-secondary-container" />}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-on-surface-variant">
                    {/* the label gives way first: the time is the shorter and the more useful */}
                    <span className="min-w-0 truncate">{t('rcat.' + r.category)}</span>
                    {r.prep_minutes ? (
                      <span className="flex shrink-0 items-center gap-0.5">
                        <Clock3 size={11} /> {r.prep_minutes} {t('recipe.minutes')}
                      </span>
                    ) : null}
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <RecipeSheet open={open} onClose={() => setOpen(false)} />
    </Page>
  )
}
