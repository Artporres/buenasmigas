/**
 * delete-account — the only place in Buenas Migas that can really delete.
 *
 * Two things cannot be done from the browser, and both of them are here:
 * removing the row in `auth.users` (which needs the service key, and must
 * never reach a phone) and emptying the family's folder in storage (the
 * database cascade takes the rows away but would leave every photo behind,
 * paid for and unreachable).
 *
 * It answers two requests:
 *   { scope: 'account' } — this person leaves for good. If they were the
 *     last member, the family goes with them; if not, the diary carries on
 *     for whoever stays and what they wrote stays written, unsigned.
 *   { scope: 'family' }  — the owner closes the family: every meal, recipe,
 *     photo and member profile. The other members keep their account and
 *     land back on the welcome screen.
 *
 * Deploy with:  supabase functions deploy delete-account
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  )

  // Who is asking. The token is checked against auth, not trusted as sent.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return json({ error: 'not_authenticated' }, 401)
  const { data: who, error: whoErr } = await admin.auth.getUser(token)
  if (whoErr || !who?.user) return json({ error: 'not_authenticated' }, 401)
  const uid = who.user.id

  const body = await req.json().catch(() => ({}))
  const scope: 'account' | 'family' = body?.scope === 'family' ? 'family' : 'account'

  const { data: profile } = await admin
    .from('profiles').select('id, family_id').eq('id', uid).maybeSingle()
  const familyId: string | null = profile?.family_id ?? null

  let isOwner = false
  let memberCount = 0
  if (familyId) {
    const [{ data: family }, { count }] = await Promise.all([
      admin.from('families').select('owner_id').eq('id', familyId).maybeSingle(),
      admin.from('profiles').select('id', { count: 'exact', head: true }).eq('family_id', familyId),
    ])
    isOwner = family?.owner_id === uid
    memberCount = count ?? 0
  }

  if (scope === 'family') {
    if (!familyId) return json({ error: 'no_family' }, 400)
    if (!isOwner) return json({ error: 'not_owner' }, 403)
    await deletePhotos(admin, familyId)
    const { error } = await admin.from('families').delete().eq('id', familyId)
    if (error) return json({ error: error.message }, 500)
    return json({ ok: true, deleted: 'family' })
  }

  // scope === 'account'
  const alone = !!familyId && memberCount <= 1
  if (alone) {
    await deletePhotos(admin, familyId!)
    await admin.from('families').delete().eq('id', familyId!)   // cascades the profile too
  } else {
    if (familyId && isOwner) {
      // the family never stays without someone who can invite or close it
      const { data: next } = await admin
        .from('profiles').select('id').eq('family_id', familyId).neq('id', uid)
        .order('created_at', { ascending: true }).limit(1).maybeSingle()
      if (next) await admin.from('families').update({ owner_id: next.id }).eq('id', familyId)
    }
    await admin.from('profiles').delete().eq('id', uid)
  }

  // Last, because everything above needs the row to still be there.
  const { error } = await admin.auth.admin.deleteUser(uid)
  if (error) return json({ error: error.message }, 500)

  return json({ ok: true, deleted: alone ? 'account_and_family' : 'account' })
})

/**
 * Every photo the family owns. The paths written in the diary are the
 * reliable list (they include the ones taken before photos were filed by
 * family), and the folder listing catches anything uploaded and then
 * dropped from a form that was never saved.
 */
async function deletePhotos(admin: ReturnType<typeof createClient>, familyId: string) {
  const paths = new Set<string>()
  const add = (v: unknown) => {
    if (typeof v === 'string' && v && !/^https?:\/\//.test(v)) paths.add(v)
  }

  const fromTable = async (table: string, column: string) => {
    const { data } = await admin.from(table).select(column).eq('family_id', familyId)
    for (const row of data ?? []) add((row as Record<string, unknown>)[column])
  }
  await Promise.all([
    fromTable('meals', 'photo_url'),
    fromTable('recipes', 'photo_url'),
    fromTable('reactions', 'photo_url'),
    fromTable('foods', 'image_url'),
    fromTable('babies', 'avatar_url'),
    fromTable('profiles', 'avatar_url'),
  ])

  // ...plus whatever sits in the family's folder, one level of folders deep.
  const { data: folders } = await admin.storage.from('media').list(familyId, { limit: 1000 })
  for (const folder of folders ?? []) {
    if (folder.id) {
      paths.add(`${familyId}/${folder.name}`)
      continue
    }
    const { data: files } = await admin.storage
      .from('media').list(`${familyId}/${folder.name}`, { limit: 1000 })
    for (const file of files ?? []) paths.add(`${familyId}/${folder.name}/${file.name}`)
  }

  const all = [...paths]
  for (let i = 0; i < all.length; i += 100) {
    await admin.storage.from('media').remove(all.slice(i, i + 100))
  }
}
