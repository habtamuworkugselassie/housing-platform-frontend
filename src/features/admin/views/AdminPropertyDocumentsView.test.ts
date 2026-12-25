import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/locales/en.json'
import AdminPropertyDocumentsView from './AdminPropertyDocumentsView.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { documentsApi } from '@/features/property/api/documents.api'

vi.mock('@/features/property/api/documents.api', async (orig) => {
  const actual: any = await orig()
  return { ...actual, documentsApi: { ...actual.documentsApi, adminList: vi.fn(), verify: vi.fn(), reject: vi.fn() } }
})

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en }, missingWarn: false, fallbackWarn: false })
const pending = { id: 'd1', propertyId: 'p1', propertyTitle: 'Villa', documentType: 'TITLE_DEED', documentNumber: 'AA/1', status: 'PENDING', fileName: 'deed.pdf', sha256: 'ab' }

function mountView() {
  return mount(AdminPropertyDocumentsView, {
    global: { plugins: [i18n, createPinia()], stubs: { AdminLayout: { template: '<div><slot /></div>' } } }
  })
}

/** Opens a row's pop-up form and sends it. */
async function act(w: ReturnType<typeof mountView>, testid: string) {
  await w.find(`[data-testid="${testid}-open"]`).trigger('click')
  await w.find(`[data-testid="${testid}-form"]`).trigger('submit')
  await flushPromises()
}

describe('AdminPropertyDocumentsView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(documentsApi.adminList).mockResolvedValue({ content: [pending], totalPages: 1 } as any)
  })

  it('shows pending documents first and drops one from the list once verified', async () => {
    vi.mocked(documentsApi.verify).mockResolvedValue({ ...pending, status: 'VERIFIED' } as any)
    const next = { ...pending, id: 'd2', propertyTitle: 'Condo' }
    vi.mocked(documentsApi.adminList)
      .mockResolvedValueOnce({ content: [pending], totalPages: 2, totalElements: 2 } as any)
      .mockResolvedValueOnce({ content: [next], totalPages: 1, totalElements: 1 } as any)
    const w = mountView()
    await flushPromises()
    expect(documentsApi.adminList).toHaveBeenCalledWith({ page: 0, size: 25, sort: 'createdAt,asc', status: 'PENDING' })
    expect(w.find('[data-testid="admin-doc-d1"]').text()).toContain('Villa')
    // The note is typed in a pop-up: the row holds no input.
    expect(w.find('[data-testid="admin-doc-d1"] input, [data-testid="admin-doc-d1"] textarea').exists()).toBe(false)
    await act(w, 'verify-d1')
    expect(documentsApi.verify).toHaveBeenCalledWith('d1', undefined)
    expect(w.find('[data-testid="admin-doc-d1"]').exists()).toBe(false)
    // The page was read again: the next document moved up and the pages are counted afresh.
    expect(documentsApi.adminList).toHaveBeenCalledTimes(2)
    expect(w.find('[data-testid="admin-doc-d2"]').text()).toContain('Condo')
    expect(w.findComponent(DataTable).props('total')).toBe(1)
    expect(w.findComponent(DataTable).props('total')).toBe(1)
  })

  it('goes back a page when the last document of the last page is dealt with', async () => {
    vi.mocked(documentsApi.reject).mockResolvedValue({ ...pending, status: 'REJECTED' } as any)
    const first = { ...pending, id: 'd0', propertyTitle: 'Tower' }
    vi.mocked(documentsApi.adminList)
      .mockResolvedValueOnce({ content: [first], totalPages: 2, totalElements: 2 } as any)
      .mockResolvedValueOnce({ content: [pending], totalPages: 2, totalElements: 2 } as any)
      .mockResolvedValueOnce({ content: [], totalPages: 1, totalElements: 1 } as any)
      .mockResolvedValueOnce({ content: [first], totalPages: 1, totalElements: 1 } as any)
    const w = mountView()
    await flushPromises()
    w.findComponent(DataTable).vm.$emit('query', { page: 1 })
    await flushPromises()
    await act(w, 'reject-d1')
    expect(vi.mocked(documentsApi.adminList).mock.calls.map((c) => (c[0] as any).page)).toEqual([0, 1, 1, 0])
    expect(w.find('[data-testid="admin-doc-d0"]').exists()).toBe(true)
    expect(w.findComponent(DataTable).props('page')).toBe(0)
  })

  it('shows the server reason when a rejection has no note', async () => {
    vi.mocked(documentsApi.reject).mockRejectedValueOnce({ response: { data: { message: 'Say why the document is rejected' } } })
    const w = mountView()
    await flushPromises()
    await act(w, 'reject-d1')
    // The failure is shown in the pop-up, which stays open.
    expect(w.find('[data-testid="reject-d1-error"]').text()).toContain('Say why the document is rejected')
  })
})
