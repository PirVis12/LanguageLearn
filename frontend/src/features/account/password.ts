import { ApiError } from '../../shared/api'
import type { Texts } from '../../shared/texts'

// The same rules as in AccountService, so that most mistakes are explained before sending.
const MIN_PASSWORD_LENGTH = 12
const MAX_PASSWORD_BYTES = 72

export function isAllowed(password: string) {
  return (
    Array.from(password).length >= MIN_PASSWORD_LENGTH &&
    new TextEncoder().encode(password).length <= MAX_PASSWORD_BYTES
  )
}

/** The login has run out, or was ended from another place. A wrong password is 422 here. */
export function isLoggedOut(error: unknown) {
  return error instanceof ApiError && error.status === 401
}

export function explain(error: unknown, t: Texts) {
  if (!(error instanceof ApiError)) return t.loadFailed
  switch (error.status) {
    case 400:
      return `${t.account.usernameRule} ${t.account.passwordRule}`
    case 401:
      return t.account.wrong
    case 422:
      return t.account.wrongPassword
    case 409:
      return t.account.taken
    case 429:
      return t.account.wait(Math.ceil((error.retryAfter ?? 60) / 60))
    default:
      return t.loadFailed
  }
}
