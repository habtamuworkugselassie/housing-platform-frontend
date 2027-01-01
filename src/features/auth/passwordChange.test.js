import { beforeEach, describe, expect, it } from 'vitest'
import { mustChangePassword, setMustChangePassword } from './passwordChange'

describe('the forced password change', () => {
  beforeEach(() => setMustChangePassword(false))

  it('is kept across a reload once the server asked for it', () => {
    setMustChangePassword(true)
    expect(mustChangePassword.value).toBe(true)
    expect(localStorage.getItem('passwordChangeRequired')).toBe('1')
  })

  it('is forgotten once the password is changed or the account signs out', () => {
    setMustChangePassword(true)
    setMustChangePassword(false)
    expect(mustChangePassword.value).toBe(false)
    expect(localStorage.getItem('passwordChangeRequired')).toBeNull()
  })

  it('is not set by an answer that does not ask for it', () => {
    setMustChangePassword(undefined)
    expect(mustChangePassword.value).toBe(false)
  })
})
