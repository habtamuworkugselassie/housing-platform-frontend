import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import AdminConstructionView from './AdminConstructionView.vue'
import api from '@/shared/api/client'
import { adminApi } from '../api/admin.api'
import { dialogs, answerDialog } from '@/shared/dialogs'

vi.mock('@/shared/api/client', async (orig) => {
  const actual = await orig<typeof import('@/shared/api/client')>()
  return { ...actual, default: { get: vi.fn(), put: vi.fn(), delete: vi.fn() } }
})
vi.mock('../api/admin.api', () => ({ adminApi: { getConstructionProjects: vi.fn() } }))
vi.mock('../components/AdminLayout.vue', () => ({ default: { template: '<div><slot /></div>' } }))

const project = {
  id: 'c1',
  name: 'Bole tower',
  description: 'Twelve floors',
  realEstateCompanyId: 'org-1',
  realEstateCompanyName: 'Merit Properties PLC',
  status: 'PLANNING',
  type: 'NEW_CONSTRUCTION',
  budget: 2500000,
  currency: 'ETB',
  overallCompletionPercentage: 40
}

function mountView() {
  return mount(AdminConstructionView, { global: { mocks: { $t: (k: string) => k } }, attachTo: document.body })
}

describe('AdminConstructionView', () => {
  beforeEach(() => vi.clearAllMocks())

  it('says so when there are no projects, and shows a load failure instead of an empty page', async () => {
    vi.mocked(adminApi.getConstructionProjects).mockResolvedValueOnce({ content: [] } as never)
    const w = mountView()
    await flushPromises()
    expect(w.find('[data-testid="table-empty"]').exists()).toBe(true)

    vi.mocked(adminApi.getConstructionProjects).mockRejectedValueOnce({ response: { data: { message: 'User must be associated with an organization' } } })
    const w2 = mountView()
    await flushPromises()
    expect(w2.find('[data-testid="table-error"]').text()).toContain('associated')
    w.unmount(); w2.unmount()
  })

  it('lists every company with budget and progress, edits a project with its status, and deletes after asking', async () => {
    vi.mocked(adminApi.getConstructionProjects).mockResolvedValue({ content: [project] } as never)
    vi.mocked(api.put).mockResolvedValue({ data: {} } as never)
    vi.mocked(api.delete).mockResolvedValue({ data: null } as never)
    const w = mountView()
    await flushPromises()
    const row = w.find('[data-testid="construction-row-c1"]').text()
    expect(row).toContain('Merit Properties PLC')
    expect(row).toContain('40%')
    expect(row).toMatch(/2,500,000/)

    await w.find('[data-testid="construction-edit-c1"]').trigger('click')
    await flushPromises()
    const name = document.body.querySelector('#cp-name') as HTMLInputElement
    name.value = 'Bole tower B'
    name.dispatchEvent(new Event('input'))
    const status = document.body.querySelector('#cp-status') as HTMLSelectElement
    status.value = 'IN_PROGRESS'
    status.dispatchEvent(new Event('change'))
    ;(document.body.querySelector('[data-testid="construction-save"]') as HTMLButtonElement).click()
    await flushPromises()
    expect(api.put).toHaveBeenCalledWith('/construction-projects/c1', expect.objectContaining({ name: 'Bole tower B', realEstateCompanyId: 'org-1', type: 'NEW_CONSTRUCTION', currency: 'ETB' }))
    expect(api.put).toHaveBeenCalledWith('/construction-projects/c1/status', null, { params: { status: 'IN_PROGRESS' } })

    await w.find('[data-testid="construction-delete-c1"]').trigger('click')
    await flushPromises()
    expect(dialogs.open.at(-1)?.message).toContain('Bole tower')
    answerDialog(dialogs.open.at(-1)!.id, true)
    await flushPromises()
    expect(api.delete).toHaveBeenCalledWith('/construction-projects/c1')
    w.unmount()
  })

  it('goes back a page when the last project of the last page is deleted', async () => {
    vi.mocked(adminApi.getConstructionProjects)
      .mockResolvedValueOnce({ content: [project], number: 1, totalPages: 2, totalElements: 101 } as never)
      .mockResolvedValueOnce({ content: [], number: 1, totalPages: 1, totalElements: 100 } as never)
      .mockResolvedValueOnce({ content: [{ ...project, id: 'c0', name: 'Kazanchis block' }], number: 0, totalPages: 1, totalElements: 100 } as never)
    vi.mocked(api.delete).mockResolvedValue({ data: null } as never)
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="construction-delete-c1"]').trigger('click')
    await flushPromises()
    answerDialog(dialogs.open.at(-1)!.id, true)
    await flushPromises()
    expect(vi.mocked(adminApi.getConstructionProjects).mock.calls.map((c) => (c[0] as any).page)).toEqual([0, 1, 0])
    expect(w.find('[data-testid="construction-row-c0"]').exists()).toBe(true)
    w.unmount()
  })

  it('a refused save stays in the edit pop-up', async () => {
    vi.mocked(adminApi.getConstructionProjects).mockResolvedValue({ content: [project] } as never)
    vi.mocked(api.put).mockRejectedValueOnce({ response: { data: { message: 'Project name is required' } } })
    const w = mountView()
    await flushPromises()
    await w.find('[data-testid="construction-edit-c1"]').trigger('click')
    await flushPromises()
    ;(document.body.querySelector('[data-testid="construction-save"]') as HTMLButtonElement).click()
    await flushPromises()
    expect(document.body.querySelector('[data-testid="construction-save-error"]')?.textContent).toContain('Project name is required')
    expect(document.body.querySelector('[data-testid="construction-edit"]')).not.toBeNull()
    w.unmount()
  })
})
