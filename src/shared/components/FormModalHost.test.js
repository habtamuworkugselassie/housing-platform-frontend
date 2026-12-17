import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { h } from 'vue'

const mounts = vi.hoisted(() => ({ list: 0 }))
const stub = (name, onMount) => ({ __esModule: true, default: { name, props: { modal: Boolean }, emits: ['close'], mounted: onMount, render() { return h('div', { 'data-testid': name, 'data-modal': String(this.modal) }) } } })
vi.mock('@/features/market/views/SellerListingsView.vue', () => stub('list', () => mounts.list++))
vi.mock('@/features/market/views/SellerListingFormView.vue', () => stub('form'))
vi.mock('@/features/admin/views/AdminMarketView.vue', () => stub('admin-market'))
vi.mock('@/features/market/views/DeveloperTendersView.vue', () => stub('tenders'))
vi.mock('@/features/market/views/DeveloperTenderFormView.vue', () => stub('tender-form'))
vi.mock('@/features/market/views/BidderConsoleView.vue', () => stub('bids'))
vi.mock('@/features/market/views/BidFormView.vue', () => stub('bid-form'))
vi.mock('@/features/dashboard/views/PropertiesHomeView.vue', () => stub('properties'))
vi.mock('@/features/identity/views/CreateAgentView.vue', () => stub('agent-form'))

import FormModalHost from './FormModalHost.vue'

/** Forms open as a pop-up over their list, at their own address. */
describe('FormModalHost', () => {
  it('opens the form over the list, keeps the list mounted, and reloads it when the form closes', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/workspace/marketplace/listings', component: FormModalHost, meta: { formHost: 'sellerListings' } },
        { path: '/workspace/marketplace/listings/:id', component: FormModalHost, meta: { formHost: 'sellerListings', formOpen: true } }
      ]
    })
    router.push('/workspace/marketplace/listings')
    await router.isReady()
    const wrapper = mount({ template: '<router-view />' }, { global: { plugins: [router], mocks: { $t: (k) => k } } })
    await flushPromises()
    expect(wrapper.find('[data-testid="list"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="form-modal"]').exists()).toBe(false)
    expect(mounts.list).toBe(1)

    await router.push('/workspace/marketplace/listings/new')
    await flushPromises()
    // The form is told it is a pop-up, and the list behind it was not torn down.
    expect(wrapper.find('[data-testid="form-modal"] [data-testid="form"]').attributes('data-modal')).toBe('true')
    expect(wrapper.find('[data-testid="list"]').exists()).toBe(true)
    expect(mounts.list).toBe(1)

    await wrapper.find('[data-testid="form-modal-close"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/workspace/marketplace/listings')
    expect(wrapper.find('[data-testid="form-modal"]').exists()).toBe(false)
    // Reloaded once, so a listing saved in the pop-up shows up.
    expect(mounts.list).toBe(2)
  })
})
