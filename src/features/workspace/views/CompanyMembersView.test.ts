import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const mine = vi.hoisted(() => vi.fn())
const listForCompany = vi.hoisted(() => vi.fn())
const approve = vi.hoisted(() => vi.fn())
const reject = vi.hoisted(() => vi.fn())
vi.mock('@/features/workspace/api/joinRequests.api', () => ({
  joinRequestsApi: { mine, listForCompany, approve, reject },
  JOIN_REQUEST_STATUS_CLASS: {}
}))
vi.mock('@/features/auth', () => ({ useAuthStore: () => ({ user: { organizationId: 'org1' } }) }))

import CompanyMembersView from './CompanyMembersView.vue'

// RowActionForm is stubbed to a button that runs its `action` prop, so approve/reject are testable.
const stubs = {
  WorkspaceLayout: { template: '<div><slot /></div>' },
  DataTable: {
    props: ['columns', 'rows', 'rowTestId'],
    template: '<div><div v-for="r in rows" :key="r.id" :data-testid="rowTestId(r)"><slot name="cell-applicantName" :row="r" /><slot name="cell-actions" :row="r" /></div></div>'
  },
  RowActionForm: {
    props: ['label', 'testid', 'action', 'fields'],
    template: '<button :data-testid="testid" @click="action({ note: \'\' })">{{ label }}</button>'
  }
}

describe("the workspace's Team members page", () => {
  beforeEach(() => {
    mine.mockReset()
    listForCompany.mockReset()
    approve.mockReset()
    reject.mockReset()
  })

  it('lists people waiting to join, for the company admin', async () => {
    mine.mockResolvedValue(null)
    listForCompany.mockResolvedValue([
      { id: 'j1', applicantName: 'Sara K', applicantEmail: 'sara@x.et', requestedRole: 'REALTOR', status: 'PENDING', createdAt: '2026-12-29T10:00:00' }
    ])
    const w = mount(CompanyMembersView, { global: { stubs } })
    await flushPromises()
    expect(listForCompany).toHaveBeenCalledWith('org1', true)
    expect(w.find('[data-testid="join-j1"]').text()).toContain('Sara K')
  })

  it('approves a request and drops it from the list', async () => {
    mine.mockResolvedValue(null)
    listForCompany.mockResolvedValue([{ id: 'j1', applicantName: 'Sara K', requestedRole: 'REALTOR', status: 'PENDING' }])
    approve.mockResolvedValue({})
    const w = mount(CompanyMembersView, { global: { stubs } })
    await flushPromises()
    await w.find('[data-testid="join-approve-j1"]').trigger('click')
    await flushPromises()
    expect(approve).toHaveBeenCalledWith('org1', 'j1')
    expect(w.find('[data-testid="join-j1"]').exists()).toBe(false)
  })

  it('declines a request', async () => {
    mine.mockResolvedValue(null)
    listForCompany.mockResolvedValue([{ id: 'j1', applicantName: 'Sara K', requestedRole: 'SUPPLIER', status: 'PENDING' }])
    reject.mockResolvedValue({})
    const w = mount(CompanyMembersView, { global: { stubs } })
    await flushPromises()
    await w.find('[data-testid="join-reject-j1"]').trigger('click')
    await flushPromises()
    expect(reject).toHaveBeenCalledWith('org1', 'j1', '')
    expect(w.find('[data-testid="join-j1"]').exists()).toBe(false)
  })

  it('tells a non-admin they cannot review requests (403)', async () => {
    mine.mockResolvedValue(null)
    listForCompany.mockRejectedValueOnce(Object.assign(new Error('forbidden'), { response: { status: 403 } }))
    const w = mount(CompanyMembersView, { global: { stubs } })
    await flushPromises()
    expect(w.find('[data-testid="members-forbidden"]').exists()).toBe(true)
  })

  it('shows a waiting message when the viewer is themselves pending', async () => {
    mine.mockResolvedValue({ id: 'me', organizationName: 'Acme', status: 'PENDING' })
    const w = mount(CompanyMembersView, { global: { stubs } })
    await flushPromises()
    expect(w.find('[data-testid="members-self-pending"]').exists()).toBe(true)
    expect(listForCompany).not.toHaveBeenCalled()
  })

  it('says so when no one is waiting', async () => {
    mine.mockResolvedValue(null)
    listForCompany.mockResolvedValue([])
    const w = mount(CompanyMembersView, { global: { stubs } })
    await flushPromises()
    expect(w.find('[data-testid="members-empty"]').exists()).toBe(true)
  })
})
