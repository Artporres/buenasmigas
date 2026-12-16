/**
 * Signed links for the family's photos.
 *
 * The bucket is private, so a photo has no address of its own: what the
 * diary stores is a path, and a link has to be asked for and expires. Doing
 * that one photo at a time would mean a request per thumbnail, so every
 * path asked for during a render is collected and signed in a single call,
 * then kept until the signature is close to running out.
 *
 * The service worker caches the file itself ignoring the signature, so a
 * photo already seen is read from the phone even when its link is new.
 */
import { useEffect, useSyncExternalStore } from 'react'
import { supabase } from './supabase'

/** What the service worker calls the photo cache; see vite.config.ts. */
const PHOTO_CACHE = 'buenasmigas-images'

/** A week per signature, refreshed at six days: no link dies on screen. */
const EXPIRES_IN = 60 * 60 * 24 * 7
const REFRESH_AFTER = 1000 * 60 * 60 * 24 * 6

type Entry = { url: string; at: number }

const cache = new Map<string, Entry>()
const queue = new Set<string>()
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setTimeout> | null = null

function emit() {
  for (const fn of listeners) fn()
}

export function subscribePhotos(fn: () => void) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

/**
 * Tells a photo of the family's from anything else that can land in the same
 * prop: the pictures that ship with the app are served from the site root,
 * a preview being uploaded is a blob, and absolute links survive from the
 * days of a public bucket. Only a bare path is ours to sign.
 */
export function isStoredPath(value: string) {
  return !/^(https?:|blob:|data:|\/)/.test(value)
}

/** The link if we have a fresh one, without asking for it. */
export function peekPhoto(path: string): string | null {
  const hit = cache.get(path)
  return hit && Date.now() - hit.at < REFRESH_AFTER ? hit.url : null
}

/** Queues a path; everything queued in the same tick is signed together. */
export function requestPhoto(path: string) {
  if (queue.has(path)) return
  queue.add(path)
  if (timer) return
  timer = setTimeout(() => void flush(), 20)
}

async function flush() {
  timer = null
  const paths = [...queue]
  queue.clear()
  if (!paths.length) return
  const { data, error } = await supabase.storage.from('media').createSignedUrls(paths, EXPIRES_IN)
  if (error) return
  const now = Date.now()
  for (const item of data ?? []) {
    if (item.signedUrl && item.path) cache.set(item.path, { url: item.signedUrl, at: now })
  }
  emit()
}

/** Keeps a link we already hold, e.g. the one a fresh upload came back with. */
export function rememberPhoto(path: string, url: string) {
  cache.set(path, { url, at: Date.now() })
  emit()
}

/** On sign-out, so the next person on this phone starts with nothing. */
/**
 * Forgets the family's photos on this device.
 *
 * The signed links were the easy half. The pictures themselves are kept by
 * the service worker, by path and ignoring the signature, so that a photo
 * already seen does not travel twice — which also meant that signing out left
 * a month of a baby's meals sitting in the browser's cache of whoever used
 * the phone next. Now they go when the session goes.
 */
export function clearPhotos() {
  cache.clear()
  queue.clear()
  emit()
  // Best effort: an old browser without caches, or one that refuses, just
  // keeps them until they expire, and that is no reason to fail signing out.
  void globalThis.caches?.delete(PHOTO_CACHE).catch(() => undefined)
}

/**
 * The link for a stored photo, or the value itself when it is already one:
 * a picture that ships with the app, a preview being uploaded, or an
 * address from the public-bucket days.
 */
export function usePhotoUrl(value?: string | null): string | null {
  const path = value && isStoredPath(value) ? value : null
  const signed = useSyncExternalStore(
    subscribePhotos,
    () => (path ? peekPhoto(path) : null),
    () => null,
  )
  useEffect(() => {
    if (path && !peekPhoto(path)) requestPhoto(path)
  }, [path])
  if (!value) return null
  return path ? signed : value
}
