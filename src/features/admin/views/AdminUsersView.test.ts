import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import AdminUsersView from './AdminUsersView.vue'
import { adminApi } from '../api/admin.api'

vi.mock('../api/admin.api', () => ({
  adminApi: { getUsers: vi.fn(), getOrganizations: vi.fn(), updateUser: vi.fn(), createUser: vi.fn() }
}))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const user = (o: Record<string, unknown> = {}) => ({ id: 'u1', firstName: 'Abebe', lastName: 'Kebede', email: 'abebe@example.com', phoneNumber: '+251911223344', roles: ['REALTOR'], organizationId: 'o1', status: 'ACTIVE', createdAt: '2026-11-15T10:00:00', ...o })

function mountView() {
  return mount(AdminUsersView, {
    global: {
      plugins: [createPinia(), i18n],
      mocks: { $tr: (s: string) => s },
      stubs: { AdminLayout: { template: '<div><slot /></div>' }, RouterLink: { props: ['to'], template: '<a><slot /></a>' } }
    }
  })
}

describe('AdminUsersView', () => {
  beforeEach(() => {
    vi.mocked(adminApi.getUsers).mockReset()
    vi.mocked(adminApi.getOrganizations).mockReset()
    vi.mocked(adminApi.updateUser).mockReset()
    vi.mocked(adminApi.getOrganizations).mockResolvedValue({ data: [{ id: 'o1', name: 'Noah Real Estate', type: 'REAL_ESTATE_COMPANY' }] } as any)
    vi.mocked(adminApi.getUsers).mockResolvedValue({ data: { content: [user(), user({ id: 'u2', firstName: 'Sara', roles: ['BUYER'], organizationId: null, status: 'INACTIVE' })], number: 0, totalPages: 4, totalElements: 80, tableFields: { email: 'text', createdAt: 'date', role: ['BUYER', 'REALTOR', 'ADMIN'] } } } as any)
  })

  it('lists the users in the shared table with their actions and the add button', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="data-table"]').exists()).toBe(true)
    const text = wrapper.text()
    for (const label of ['Abebe Kebede', 'abebe@example.com', 'REALTOR', 'Noah Real Estate', 'Active', 'View', 'Edit', 'Disable', 'Enable', '+ Add User']) expect(text).toContain(label)
  })

  it('asks the server for the next page, and starts from the first page when a filter changes', async () => {
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="table-next"]').trigger('click')
    await flushPromises()
    expect(adminApi.getUsers).toHaveBeenLastCalledWith({ page: 1, size: 25, sort: 'createdAt,desc' }, {})
    // The role is one of the table's own Filters, with the roles the server named.
    await wrapper.find('[data-testid="table-filters"]').trigger('click')
    await wrapper.find('[data-testid="table-filter-role"]').setValue('BUYER')
    await flushPromises()
    expect(adminApi.getUsers).toHaveBeenLastCalledWith({ page: 0, size: 25, sort: 'createdAt,desc', role: 'BUYER' }, {})
  })

  it('disables a user from the actions column', async () => {
    vi.mocked(adminApi.updateUser).mockResolvedValue({ data: {} } as any)
    const wrapper = mountView()
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text() === 'Disable')!.trigger('click')
    await flushPromises()
    expect(adminApi.updateUser).toHaveBeenCalledWith('u1', { enabled: false, status: 'INACTIVE' })
  })

  it('shows a failed load in the table, with a retry', async () => {
    vi.mocked(adminApi.getUsers).mockReset()
    vi.mocked(adminApi.getUsers).mockRejectedValueOnce(new Error('Server is down'))
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="table-error"]').text()).toContain('Server is down')
    expect(wrapper.text()).toContain('Retry')
  })
})
