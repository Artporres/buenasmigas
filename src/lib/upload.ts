import { rememberPhoto } from './photos'
import { supabase } from './supabase'

/** Downscales an image in the browser before upload so photos stay small. */
async function shrink(file: File, max = 1280, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) return file
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return file
  ctx.drawImage(bitmap, 0, 0, w, h)
  const blob = await new Promise<Blob | null>((res) =>
    canvas.toBlob(res, 'image/jpeg', quality),
  )
  return blob ?? file
}

/**
 * Uploads a photo into the family's own folder and returns its path.
 *
 * The path is what gets written in the diary: the bucket is private, so
 * there is no permanent address to store. The link for the photo just
 * uploaded is kept in hand, so the form shows it without asking again.
 */
export async function uploadImage(file: File, folder: string, familyId: string): Promise<string> {
  const blob = await shrink(file)
  const path = `${familyId}/${folder}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage
    .from('media')
    .upload(path, blob, { contentType: 'image/jpeg', upsert: false })
  if (error) throw error
  const { data } = await supabase.storage.from('media').createSignedUrl(path, 60 * 60 * 24 * 7)
  if (data?.signedUrl) rememberPhoto(path, data.signedUrl)
  return path
}
