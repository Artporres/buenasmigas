/**
 * One way for anything outside React to say something to the family.
 *
 * It exists for failed writes. Ten or so buttons fired their write and never
 * looked back — rate a meal, tick something off the shopping list, change a
 * food's status — so if the phone was out of reach of the network the screen
 * simply did not change and nobody was told why. React Query can catch every
 * one of those in a single place, but that place is outside the tree, where
 * the toast and the translations live. So the tree hands them over.
 */
let notifier: ((key: string) => void) | null = null

export function setNotifier(fn: ((key: string) => void) | null) {
  notifier = fn
}

/** Says `key`, translated, if anyone is listening yet. */
export function notify(key: string) {
  notifier?.(key)
}
