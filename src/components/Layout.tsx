import { NavLink, useLocation } from 'react-router-dom'
import { CalendarDays, ChefHat, Clock3, Home, Apple } from 'lucide-react'
import { useI18n } from '@/i18n'
import { cn } from './ui'

const tabs = [
  { to: '/', icon: Home, key: 'nav.home', end: true },
  { to: '/foods', icon: Apple, key: 'nav.foods' },
  { to: '/planner', icon: CalendarDays, key: 'nav.planner' },
  { to: '/recipes', icon: ChefHat, key: 'nav.recipes' },
  { to: '/history', icon: Clock3, key: 'nav.history' },
]

export function BottomNav() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant bg-surface/95 shadow-float backdrop-blur">
      <div className="mx-auto flex max-w-lg">
        {tabs.map(({ to, icon: Icon, key, end }) => {
          const active = end ? pathname === to : pathname.startsWith(to)
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium',
                'transition-colors duration-150 ease-state',
                active ? 'text-primary' : 'text-on-surface-variant',
              )}
            >
              <Icon size={22} strokeWidth={active ? 2.2 : 1.8} />
              {t(key)}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

export function Page({
  title, right, children, subtitle, below,
}: {
  title: string
  subtitle?: string
  right?: React.ReactNode
  /**
   * Sits inside the sticky header, under the title. For what has to stay in
   * sight while the page scrolls — on a screen about one child, which child.
   */
  below?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto min-h-full max-w-lg pb-24">
      <header className="safe-top sticky top-0 z-30 bg-background/90 px-5 pb-3 pt-6 backdrop-blur">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            {subtitle && (
              <p className="truncate text-xs font-medium tabular-nums text-on-surface-variant">{subtitle}</p>
            )}
            {/*
              Hasta dos líneas antes de cortar. «Avena con manzana y canela»
              se quedaba en «Avena con manzan…» teniendo sitio de sobra justo
              debajo, y el nombre de una receta es lo que estás buscando.
            */}
            <h1 className="line-clamp-2 text-balance font-display text-headline text-on-surface">{title}</h1>
          </div>
          {right}
        </div>
        {below}
      </header>
      <main className="space-y-6 px-5 pt-2">{children}</main>
    </div>
  )
}
