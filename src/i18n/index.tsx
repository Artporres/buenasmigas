import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { en } from './en'
import { es } from './es'

export type Lang = 'en' | 'es'
const dicts: Record<Lang, Record<string, string>> = { en, es }

interface I18nValue {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: string, vars?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nValue | null>(null)

function initialLang(): Lang {
  const stored = localStorage.getItem('lb.lang')
  if (stored === 'en' || stored === 'es') return stored
  return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'es'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  useEffect(() => {
    localStorage.setItem('lb.lang', lang)
    document.documentElement.lang = lang
  }, [lang])

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      // Both languages have a plain one/other split, so a `_one` key is enough.
      const singular = vars?.n === 1 ? key + '_one' : null
      const pick = (d: Record<string, string>) =>
        (singular ? d[singular] : undefined) ?? d[key]
      let s = pick(dicts[lang]) ?? pick(dicts.en) ?? key
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          s = s.replaceAll('{' + k + '}', String(v))
        }
      }
      return s
    },
    [lang],
  )

  const value = useMemo(() => ({ lang, setLang: setLangState, t }), [lang, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

/**
 * The same lookup as `t`, in a language you name.
 *
 * `t` belongs to the render that made it, so a function that changes the
 * language and then announces it would announce it in the language it is
 * leaving: «Guardado» on a screen that already reads English.
 */
export function tIn(l: Lang, key: string) {
  return dicts[l][key] ?? dicts.en[key] ?? key
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}

/** Food names are stored in both languages. */
export function foodName(
  food: { name_en: string; name_es: string } | null | undefined,
  lang: Lang,
): string {
  if (!food) return ''
  return (lang === 'es' ? food.name_es : food.name_en) || food.name_en || food.name_es
}

/**
 * The note under a food's name, in the language being read.
 *
 * Falls back to the other language before giving up, because a family writing
 * their own food writes the note once; and last of all to `description`, the
 * single English column of before, so a phone talking to a database where
 * 07_food_descriptions.sql has not been run yet still shows something.
 */
export function foodDescription(
  food:
    | { description_en?: string | null; description_es?: string | null; description?: string | null }
    | null
    | undefined,
  lang: Lang,
): string {
  if (!food) return ''
  const mine = lang === 'es' ? food.description_es : food.description_en
  const other = lang === 'es' ? food.description_en : food.description_es
  return mine || other || food.description || ''
}
