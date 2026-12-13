import { describe, expect, it } from 'vitest'
import { accountHome } from './accountHome'

const account = (roles: string[], organizationId: string | null = null, isAdmin = false) => ({ isAdmin, user: { organizationId }, hasRole: (r: string) => roles.includes(r) })

describe('accountHome', () => {
  it('takes a buyer with no company to its workspace, not the bare dashboard', () => {
    expect(accountHome(account(['BUYER']))).toBe('/workspace')
  })
  it('takes a company account to its workspace', () => {
    expect(accountHome(account(['REALTOR'], 'o1'))).toBe('/workspace')
    expect(accountHome(account(['BUYER', 'SUPPLIER'], 'o1'))).toBe('/workspace')
  })
  it('takes an admin to the admin portal, and an account still setting up a company to its workspace', () => {
    expect(accountHome(account([], null, true))).toBe('/admin')
    expect(accountHome(account(['REALTOR']))).toBe('/workspace')
    expect(accountHome(account(['BANKER']))).toBe('/workspace')
  })
})
