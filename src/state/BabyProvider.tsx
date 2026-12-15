/**
 * Which child the screens about a child are showing.
 *
 * The choice is remembered between sessions: somebody spending an evening
 * going through Jon's reactions should not be dropped back on his sister
 * every time they open another screen.
 *
 * It is remembered as an id, and an id can go stale — the child was deleted,
 * or this is a different family on the same phone. Both end the same way:
 * fall back to the eldest rather than show an empty screen.
 */
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from './AuthProvider'
import type { Baby } from '@/lib/types'

const STORAGE_KEY = 'lb.baby'

type BabyValue = {
  babies: Baby[]
  baby: Baby | null
  babyId: string | null
  setBabyId: (id: string) => void
  isLoading: boolean
}

const BabyContext = createContext<BabyValue | null>(null)

export function BabyProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const familyId = profile?.family_id ?? null

  const { data: babies = [], isLoading } = useQuery({
    queryKey: ['babies', familyId],
    enabled: !!familyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('babies').select('*').eq('family_id', familyId!)
        .order('created_at').order('id')
      if (error) throw new Error(error.message)
      return (data ?? []) as Baby[]
    },
  })

  const [chosen, setChosen] = useState<string | null>(
    () => localStorage.getItem(STORAGE_KEY),
  )

  const baby = babies.find((b) => b.id === chosen) ?? babies[0] ?? null

  // The stored choice was for somebody who is no longer here.
  useEffect(() => {
    if (baby && baby.id !== chosen) {
      setChosen(baby.id)
      localStorage.setItem(STORAGE_KEY, baby.id)
    }
  }, [baby, chosen])

  const value = useMemo<BabyValue>(() => ({
    babies,
    baby,
    babyId: baby?.id ?? null,
    isLoading,
    setBabyId: (id: string) => {
      setChosen(id)
      localStorage.setItem(STORAGE_KEY, id)
    },
  }), [babies, baby, isLoading])

  return <BabyContext.Provider value={value}>{children}</BabyContext.Provider>
}

export function useBabyContext(): BabyValue {
  return useContext(BabyContext) ?? {
    babies: [], baby: null, babyId: null, isLoading: false, setBabyId: () => {},
  }
}
