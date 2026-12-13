import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/locales/en.json'
import AdminOutreachTemplatesCard from './AdminOutreachTemplatesCard.vue'
import { outreachApi } from '@/features/outreach/api/outreach.api'

vi.mock('@/features/outreach/api/outreach.api', () => ({ outreachApi: { templates: vi.fn(), updateTemplate: vi.fn() } }))

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })

describe('AdminOutreachTemplatesCard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists the campaign templates and saves an edited one', async () => {
    vi.mocked(outreachApi.templates).mockResolvedValue([{ id: 't1', templateKey: 'BANK', locale: 'en', subject: 'S', body: 'B' }] as any)
    vi.mocked(outreachApi.updateTemplate).mockImplementation(async (id, body) => ({ id, templateKey: 'BANK', locale: 'en', ...body }) as any)
    const w = mount(AdminOutreachTemplatesCard, { global: { plugins: [i18n] } })
    await flushPromises()

    expect(w.find('[data-testid="template-t1"]').text()).toContain('BANK · EN')
    await w.find('[data-testid="template-t1"] input').setValue('Join the expo')
    await w.find('[data-testid="template-save-t1"]').trigger('click')
    await flushPromises()

    expect(outreachApi.updateTemplate).toHaveBeenCalledWith('t1', { subject: 'Join the expo', body: 'B' })
    expect(w.find('[data-testid="template-saved"]').exists()).toBe(true)
  })
})
