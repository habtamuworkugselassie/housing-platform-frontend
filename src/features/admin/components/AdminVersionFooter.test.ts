import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AdminVersionFooter from './AdminVersionFooter.vue'
import api from '@/shared/api/client'

vi.mock('@/shared/api/client', () => ({ default: { get: vi.fn() } }))
const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })

describe('AdminVersionFooter', () => {
  it('shows the backend release it asked for', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { version: '1.4.2', commit: 'abcdef1234', builtAt: '2026-12-13T10:00:00Z' } })
    const w = mount(AdminVersionFooter, { global: { plugins: [i18n] } })
    await flushPromises()
    expect(api.get).toHaveBeenCalledWith('/public/version')
    const b = w.find('[data-testid="backend-version"]')
    expect(b.text()).toBe('v1.4.2')
    expect(b.attributes('title')).toBe('abcdef1 · 2026-12-13T10:00:00Z')
  })

  it('stays quiet when the backend does not answer', async () => {
    vi.mocked(api.get).mockRejectedValue(new Error('down'))
    const w = mount(AdminVersionFooter, { global: { plugins: [i18n] } })
    await flushPromises()
    expect(w.find('[data-testid="backend-version"]').text()).toBe('—')
  })
})
