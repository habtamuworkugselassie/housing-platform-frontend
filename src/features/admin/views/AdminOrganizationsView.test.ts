import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import AdminOrganizationsView from './AdminOrganizationsView.vue'
import { adminApi } from '../api/admin.api'

vi.mock('../api/admin.api', () => ({
  adminApi: { getOrganizations: vi.fn(), approveOrganization: vi.fn() }
}))
vi.mock('vue-router', async (original) => ({ ...(await original<typeof import('vue-router')>()), useRoute: () => ({ query: {} }) }))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const org = (o: Record<string, unknown> = {}) => ({ id: 'o1', name: 'Noah Real Estate', type: 'REAL_ESTATE_COMPANY', status: 'PENDING', city: 'Addis Ababa', country: 'Ethiopia', email: 'info@noah.example', createdAt: '2026-11-15T10:00:00', ...o })

function mountView() {
  return mount(AdminOrganizationsView, {
    global: {
      plugins: [createPinia(), i18n],
      mocks: { $tr: (s: string) => s },
      stubs: { AdminLayout: { template: '<div><slot /></div>' }, ProvisionPrimaryUserModal: true, VerifiedBadge: true, SampleBadge: true, RouterLink: { template: '<a><slot /></a>' } }
    }
  })
}

describe('AdminOrganizationsView', () => {
  beforeEach(() => {
    vi.mocked(adminApi.getOrganizations).mockReset()
    vi.mocked(adminApi.approveOrganization).mockReset()
    vi.mocked(adminApi.getOrganizations).mockResolvedValue({
      data: [org(), org({ id: 'o2', name: 'Abay Bank', type: 'BANK', status: 'APPROVED', createdAt: '2026-12-01T10:00:00' }), org({ id: 'o3', name: 'Zemen Supplies', type: 'SUPPLIER', status: 'SUSPENDED', createdAt: '2026-10-01T10:00:00' })]
    } as any)
  })

  it('lists the organizations in the shared table, newest first, with the actions of each status', async () => {
    const wrapper = mountView()
    await flushPromises()
    const rows = wrapper.findAll('[data-testid^="org-row-"]')
    expect(rows.map((r) => r.attributes('data-testid'))).toEqual(['org-row-o2', 'org-row-o1', 'org-row-o3'])
    const pending = wrapper.find('[data-testid="org-row-o1"]')
    expect(pending.text()).toContain('Noah Real Estate')
    expect(pending.text()).toContain('Addis Ababa, Ethiopia')
    expect(pending.find('a[href="mailto:info@noah.example"]').exists()).toBe(true)
    for (const id of ['org-approve', 'org-reject', 'org-edit', 'org-view', 'org-status', 'org-docs']) expect(pending.find(`[data-testid="${id}"]`).exists()).toBe(true)
    expect(wrapper.find('[data-testid="org-row-o2"] [data-testid="org-suspend"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="org-row-o3"] [data-testid="org-reactivate"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('admin.registerOrganization')
  })

  it('narrows the rows by status tab and by type', async () => {
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="status-tab-APPROVED"]').trigger('click')
    expect(wrapper.findAll('[data-testid^="org-row-"]').map((r) => r.attributes('data-testid'))).toEqual(['org-row-o2'])
    await wrapper.find('[data-testid="status-tab-ALL"]').trigger('click')
    await wrapper.find('[data-testid="org-type-filter"]').setValue('SUPPLIER')
    expect(wrapper.findAll('[data-testid^="org-row-"]').map((r) => r.attributes('data-testid'))).toEqual(['org-row-o3'])
    expect(wrapper.text()).toContain('admin.manageMaterialSubcategories')
  })

  it('searches on the server and approves from the actions column', async () => {
    vi.mocked(adminApi.approveOrganization).mockResolvedValue({} as any)
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="org-search"]').setValue('noah')
    await flushPromises()
    expect(adminApi.getOrganizations).toHaveBeenLastCalledWith({ search: 'noah' })
    await wrapper.find('[data-testid="org-row-o1"] [data-testid="org-approve"]').trigger('click')
    await flushPromises()
    expect(adminApi.approveOrganization).toHaveBeenCalledWith('o1')
  })

  it('shows a failed load in the table, with a retry', async () => {
    vi.mocked(adminApi.getOrganizations).mockReset()
    vi.mocked(adminApi.getOrganizations).mockRejectedValueOnce(new Error('Server is down'))
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="table-error"]').text()).toBe('Server is down')
    expect(wrapper.text()).toContain('admin.orgList.retry')
  })
})
