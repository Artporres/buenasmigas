/**
 * Supabase answers in English, and the app does not.
 *
 * It answers by code since v2, which is what this reads: the English text is
 * the server's to change, the code is not. Older servers send no code for
 * some errors, so the words are the second try and the raw message the last
 * one — a sentence in English beats a made-up translation of something we
 * did not expect.
 *
 * `invalid_credentials` is the same answer for a wrong password and for an
 * address with no account, on purpose: otherwise anyone could find out who
 * has signed up by typing addresses. The Spanish stays just as vague.
 */

const BY_CODE: Record<string, string> = {
  invalid_credentials: 'auth.errWrong',
  email_not_confirmed: 'auth.errUnconfirmed',
  user_already_exists: 'auth.errExists',
  email_exists: 'auth.errExists',
  weak_password: 'auth.minPassword',
  over_email_send_rate_limit: 'auth.errTooManyEmails',
  over_request_rate_limit: 'auth.errTooMany',
}

const BY_TEXT: [RegExp, string][] = [
  [/invalid login credentials/i, 'auth.errWrong'],
  [/email not confirmed/i, 'auth.errUnconfirmed'],
  [/already registered|already exists/i, 'auth.errExists'],
  [/password should be at least/i, 'auth.minPassword'],
  [/email rate limit exceeded/i, 'auth.errTooManyEmails'],
  [/rate limit|too many requests/i, 'auth.errTooMany'],
]

/** The key to say it in our words, or null to fall back to the server's. */
export function authErrorKey(err: unknown): string | null {
  const e = err as { code?: unknown; message?: unknown } | null
  const code = typeof e?.code === 'string' ? e.code : null
  if (code && BY_CODE[code]) return BY_CODE[code]
  const message = typeof e?.message === 'string' ? e.message : ''
  return BY_TEXT.find(([re]) => re.test(message))?.[1] ?? null
}
