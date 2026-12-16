/**
 * Belonging to a family: creating one, inviting, joining, leaving, and the
 * two ways out of the app that cannot be undone.
 *
 * Every write here goes through a database function rather than a table, so
 * the rules — an invitation only opens for the address it was written to,
 * the family has a ceiling, the owner is never left blank — live in one
 * place and hold whatever the app happens to do.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/lib/types'

/** Bumped whenever the privacy notice changes in a way people should re-read. */
export const PRIVACY_VERSION = '2026-12-14'

export type PendingInvite = { code: string; family_name: string; invited_by_name: string }

export type InvitationPreview = {
  family_name: string
  baby_name: string | null
  invited_by_name: string
  member_count: number
}

export type Invitation = {
  id: string
  email: string
  code: string
  status: string
  expires_at: string
  created_at: string
}

export type FamilyContents = {
  meals: number
  recipes: number
  foods: number
  photos: number
  members: number
}

/** Tidies what someone pasted: `abcd-efgh`, spaces and all, is a code. */
export function tidyCode(raw: string) {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
}

/** Invitations waiting for the address we signed in with. */
export function useMyInvitations(enabled = true) {
  return useQuery({
    queryKey: ['my-invitations'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_invitations')
      if (error) throw error
      return (data ?? []) as PendingInvite[]
    },
  })
}

export function useCreateFamily() {
  return useMutation({
    mutationFn: async (
      v: { familyName: string; babyName: string; birthDate: string | null; lang: string },
    ) => {
      // The six starter recipes are written in one language and keep it, so
      // the database needs to know which one before it makes the family.
      // ensure_profile only sets the locale the first time somebody signs in.
      const { data: who } = await supabase.auth.getUser()
      if (who?.user) {
        await supabase.from('profiles').update({ locale: v.lang }).eq('id', who.user.id)
      }
      const { data, error } = await supabase.rpc('create_family', {
        p_family_name: v.familyName,
        p_baby_name: v.babyName,
        p_birth_date: v.birthDate,
        p_privacy_version: PRIVACY_VERSION,
      })
      if (error) throw error
      return (Array.isArray(data) ? data[0] : data) as Profile
    },
  })
}

/** What the invited person is shown before they commit to anything. */
export function usePeekInvitation() {
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc('peek_invitation', { p_code: tidyCode(code) })
      if (error) throw error
      const row = (Array.isArray(data) ? data[0] : data) as InvitationPreview | undefined
      if (!row) throw new Error('invitation_invalid')
      return row
    },
  })
}

export function useAcceptInvitation() {
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc('accept_invitation', {
        p_code: tidyCode(code),
        p_privacy_version: PRIVACY_VERSION,
      })
      if (error) throw error
      return (Array.isArray(data) ? data[0] : data) as Profile
    },
  })
}

/** The invitations this family has out, for the list in Profile. */
export function useFamilyInvitations(familyId: string | null) {
  return useQuery({
    queryKey: ['invitations', familyId],
    enabled: !!familyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('invitations')
        .select('id, email, code, status, expires_at, created_at')
        .eq('family_id', familyId!)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []).filter((i) => new Date(i.expires_at) > new Date()) as Invitation[]
    },
  })
}

export function useInviteMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (email: string) => {
      const { data, error } = await supabase.rpc('invite_member', { p_email: email })
      if (error) throw error
      return (Array.isArray(data) ? data[0] : data) as Invitation
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invitations'] }),
  })
}

export function useRevokeInvitation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('revoke_invitation', { p_id: id })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invitations'] }),
  })
}

export function useRemoveMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('remove_member', { p_id: id })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

export function useLeaveFamily() {
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('leave_family')
      if (error) throw error
    },
  })
}

/** The counts behind every deletion warning: nobody confirms a number they cannot see. */
export function useFamilyContents(familyId: string | null) {
  return useQuery({
    queryKey: ['family-contents', familyId],
    enabled: !!familyId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('family_contents')
      if (error) throw error
      return (Array.isArray(data) ? data[0] : data) as FamilyContents
    },
  })
}

/**
 * The only two irreversible actions in the app. They run in an edge function
 * because deleting the account itself, and emptying the family's folder in
 * storage, need a key that must never reach a phone.
 */
export async function deleteForever(scope: 'account' | 'family') {
  const { data, error } = await supabase.functions.invoke('delete-account', { body: { scope } })
  if (error) throw error
  if ((data as { error?: string })?.error) throw new Error((data as { error: string }).error)
  return data as { ok: true; deleted: string }
}

/**
 * Everything this family has written, as one file. Offered next to the
 * deletion buttons on purpose: leaving should not mean losing the diary.
 */
export async function exportFamilyData(familyId: string, familyName: string) {
  const tables = ['babies', 'foods', 'recipes', 'recipe_ingredients', 'meals', 'meal_items',
    'consumptions', 'reactions', 'shopping_items'] as const
  const out: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    family: familyName,
    note: 'Buenas Migas export. Photo fields hold the path of the photo inside your family folder.',
  }
  for (const table of tables) {
    // the two child tables hang off their parent and have no family of their own
    const q = supabase.from(table).select('*')
    const { data } = table === 'recipe_ingredients' || table === 'meal_items'
      ? await q
      : await q.eq('family_id', familyId)
    out[table] = data ?? []
  }

  const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `buenasmigas-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Turns what the database refused into something a person can read. Every
 * failed code gives the same answer on purpose: a message per cause would
 * say whether a code exists and whose address it belongs to.
 */
export function familyErrorKey(e: unknown): string {
  const m = (e as Error)?.message ?? ''
  if (m.includes('too_many_attempts')) return 'onb.err.tooMany'
  if (m.includes('invitation_invalid')) return 'onb.err.invalid'
  if (m.includes('family_full')) return 'onb.err.full'
  if (m.includes('already_in_family')) return 'onb.err.alreadyIn'
  if (m.includes('already_member')) return 'onb.err.alreadyMember'
  if (m.includes('bad_email')) return 'onb.err.badEmail'
  if (m.includes('last_member')) return 'onb.err.lastMember'
  if (m.includes('not_owner')) return 'onb.err.notOwner'
  return 'onb.err.generic'
}
