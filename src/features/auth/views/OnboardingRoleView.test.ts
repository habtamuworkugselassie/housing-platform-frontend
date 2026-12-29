import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const push = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
  useRoute: () => ({ query: {} })
}))

const chooseRole = vi.fn().mockResolvedValue({})
vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ chooseRole, isAdmin: false, hasRole: () => false }) }))

const get = vi.fn()
vi.mock('@/shared/api/client', () => ({ default: { get: (...a: unknown[]) => get(...a) } }))

import OnboardingRoleView from './OnboardingRoleView.vue'

const mountView = () =>
  mount(OnboardingRoleView, { global: { mocks: { $t: (k: string) => k, $tr: (v: string) => v, $trv: (v: string) => v } } })

describe('OnboardingRoleView', () => {
  beforeEach(() => {
    push.mockReset()
    chooseRole.mockReset().mockResolvedValue({})
    get.mockReset().mockResolvedValue({ data: [] })
  })

  it('offers the four workspace roles', () => {
    const w = mountView()
    for (const role of ['BUYER', 'REALTOR', 'BANKER', 'SUPPLIER']) {
      expect(w.find(`[data-testid="role-${role}"]`).exists()).toBe(true)
    }
    // No company block until a company role is chosen.
    expect(w.find('[data-testid="org-choice"]').exists()).toBe(false)
  })

  it('sends a buyer straight to the workspace without changing the role', async () => {
    const w = mountView()
    await w.find('[data-testid="role-BUYER"]').trigger('click')
    await w.find('[data-testid="onboarding-continue"]').trigger('click')
    await flushPromises()
    expect(chooseRole).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('/workspace')
  })

  it('a realtor registering a new company sets the role, then opens the company form', async () => {
    const w = mountView()
    await w.find('[data-testid="role-REALTOR"]').trigger('click')
    expect(w.find('[data-testid="org-choice"]').exists()).toBe(true)
    await w.findAll('input[type="radio"]')[1].setValue() // "Register a new company"
    await w.find('[data-testid="onboarding-continue"]').trigger('click')
    await flushPromises()
    expect(chooseRole).toHaveBeenCalledWith({ role: 'REALTOR' })
    expect(push).toHaveBeenCalledWith('/workspace/register-company')
  })

  it('a realtor joining an existing company links it and lands in the workspace', async () => {
    get.mockResolvedValue({ data: [{ id: 'org-1', name: 'Dream Team Trading PLC' }] })
    const w = mountView()
    await w.find('[data-testid="role-REALTOR"]').trigger('click')
    await flushPromises() // loads the marketplace companies
    await w.find('[data-testid="org-select"]').setValue('org-1')
    await w.find('[data-testid="onboarding-continue"]').trigger('click')
    await flushPromises()
    expect(chooseRole).toHaveBeenCalledWith({ role: 'REALTOR', organizationId: 'org-1' })
    expect(push).toHaveBeenCalledWith('/workspace')
  })

  it('will not continue a company role until a company is chosen', async () => {
    const w = mountView()
    await w.find('[data-testid="role-BANKER"]').trigger('click')
    await flushPromises()
    await w.find('[data-testid="onboarding-continue"]').trigger('click')
    await flushPromises()
    expect(chooseRole).not.toHaveBeenCalled()
    expect(w.find('[data-testid="onboarding-error"]').exists()).toBe(true)
  })
})
