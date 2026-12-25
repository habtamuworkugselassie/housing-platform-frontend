import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import AdminPropertiesView from './AdminPropertiesView.vue'
import { adminApi } from '../api/admin.api'

vi.mock('../api/admin.api', () => ({
  adminApi: { getProperties: vi.fn(), getOrganizations: vi.fn(), deleteProperty: vi.fn() }
}))

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

const property = (o: Record<string, unknown> = {}) => ({ id: 'p1', title: 'Bole 3BR', category: 'FOR_SALE', city: 'Addis Ababa', country: 'Ethiopia', priceETB: 5000000, status: 'AVAILABLE', featured: true, ...o })

function mountView() {
  return mount(AdminPropertiesView, {
    global: {
      plugins: [createPinia(), i18n],
      mocks: { $tr: (s: string) => s },
      stubs: { AdminLayout: { template: '<div><slot /></div>' }, PropertyLoanLinkModal: true, PropertyTourEditor: true, OsmMapPicker: true }
    }
  })
}

describe('AdminPropertiesView', () => {
  beforeEach(() => {
    vi.mocked(adminApi.getProperties).mockReset()
    vi.mocked(adminApi.getOrganizations).mockReset()
    vi.mocked(adminApi.getOrganizations).mockResolvedValue({ data: [] } as any)
    vi.mocked(adminApi.getProperties).mockResolvedValue({ content: [property(), property({ id: 'p2', title: 'Kazanchis shop', featured: false })], number: 0, totalPages: 3, totalElements: 120, tableFields: { title: 'text', city: 'text', priceETB: 'number', status: ['AVAILABLE', 'RESERVED', 'SOLD', 'WITHDRAWN'], category: ['FOR_SALE', 'FOR_RENTAL'] } })
  })

  it('lists the properties in the shared table with their actions and the create button', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(adminApi.getProperties).toHaveBeenCalledWith({ page: 0, size: 25, sort: 'createdAt,desc' })
    expect(wrapper.find('[data-testid="data-table"]').exists()).toBe(true)
    const text = wrapper.text()
    for (const label of ['Bole 3BR', 'Addis Ababa, Ethiopia', 'Create Property Credit', 'View', 'Edit', 'Delete', 'Create property']) expect(text).toContain(label)
    expect(wrapper.find('[data-testid="delete-property-p2"]').exists()).toBe(true)
  })

  it('asks the server for the next page and for a filtered list', async () => {
    const wrapper = mountView()
    await flushPromises()
    await wrapper.find('[data-testid="table-next"]').trigger('click')
    await flushPromises()
    expect(adminApi.getProperties).toHaveBeenLastCalledWith({ page: 1, size: 25, sort: 'createdAt,desc' })
    // The status is the table's own filter now, asked of the server for the whole list.
    await wrapper.find('[data-testid="table-filter-status"]').setValue('SOLD')
    await flushPromises()
    expect(adminApi.getProperties).toHaveBeenLastCalledWith({ page: 0, size: 25, sort: 'createdAt,desc', status: 'SOLD' })
  })

  it('shows a failed load in the table', async () => {
    vi.mocked(adminApi.getProperties).mockReset()
    vi.mocked(adminApi.getProperties).mockRejectedValueOnce({ response: { data: { message: 'Server is down' } } })
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="table-error"]').text()).toBe('Server is down')
  })
})
