import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import BoothMap from './BoothMap.vue'

const i18n = createI18n({ legacy: false, globalInjection: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
const booths = [
  { code: '01', block: 'P', col: 0, row: 1, boothType: 'STANDARD', sizeSqm: 9, status: 'AVAILABLE' },
  { code: 'A101', block: 'A', col: 1, row: 1, boothType: 'PREMIUM', sizeSqm: 9, status: 'AVAILABLE' },
  { code: 'A102', block: 'A', col: 2, row: 1, boothType: 'PREMIUM', sizeSqm: 9, status: 'HELD' },
  { code: 'B101', block: 'B', col: 3, row: 1, boothType: 'PREMIUM', sizeSqm: 9, status: 'SOLD' },
  { code: 'D120', block: 'D', col: 10, row: 10, boothType: 'CORNER', sizeSqm: 9, status: 'AVAILABLE' }
]

const RouterLink = { props: ['to'], template: '<a :href="typeof to === \'string\' ? to : JSON.stringify(to)"><slot /></a>' }

function mountMap(props: Record<string, unknown> = {}) {
  return mount(BoothMap, { props: { booths, ...props }, global: { plugins: [i18n], stubs: { RouterLink } } })
}

const withExhibitors = booths.map((b) =>
  b.code === 'B101'
    ? { ...b, exhibitorName: 'Dream Team Trading PLC', exhibitorSlug: 'dream-team', exhibitorLogoUrl: '/logo.png' }
    : b
)

describe('BoothMap', () => {
  it('draws every booth with its code', () => {
    const w = mountMap()
    expect(w.findAll('g.booth')).toHaveLength(5)
    expect(w.text()).toContain('D120')
  })

  it('on the public plan, an exhibitor booth has no native <title> (the hover card covers it), other booths keep theirs', () => {
    const w = mount(BoothMap, { props: { booths: withExhibitors }, global: { plugins: [i18n], stubs: { RouterLink } } })
    expect(w.find('[data-code="B101"] title').exists()).toBe(false)
    expect(w.find('[data-code="A101"] title').exists()).toBe(true)
  })

  it('lets a sponsor pick only available booths, up to the package count', async () => {
    const w = mountMap({ selectable: true, maxSelect: 1, selected: [] })
    const g = w.findAll('g.booth')
    await g[2].trigger('click') // HELD: ignored
    await g[3].trigger('click') // SOLD: ignored
    expect(w.emitted('update:selected')).toBeUndefined()
    await g[1].trigger('click')
    expect(w.emitted('update:selected')?.[0]).toEqual([['A101']])
    await w.setProps({ selected: ['A101'] })
    await g[4].trigger('click') // one-booth package: the pick swaps to D120
    expect(w.emitted('update:selected')?.[1]).toEqual([['D120']])
    await w.setProps({ selected: ['A101'] })
    await g[1].trigger('click') // unpick
    expect(w.emitted('update:selected')?.[2]).toEqual([[]])
  })

  it('keeps the picked booths within the package price', async () => {
    const priced = booths.map((b) => ({ ...b, priceEtb: b.boothType === 'PREMIUM' ? 450000 : b.boothType === 'CORNER' ? 300000 : 250000 }))
    // A 250,000 package: the 450,000 front-row booth is out of reach, the 250,000 one is fine.
    const w = mount(BoothMap, { props: { booths: priced, selectable: true, maxSelect: 2, selected: [], budget: 250000 }, global: { plugins: [i18n] } })
    const g = w.findAll('g.booth')
    expect(g[1].classes()).toContain('ineligible')
    expect(w.find('[data-testid="price-legend"]').text()).toContain('450,000')
    await g[1].trigger('click')
    expect(w.emitted('update:selected')).toBeUndefined()
    await g[0].trigger('click')
    expect(w.emitted('update:selected')?.[0]).toEqual([['01']])
    // With 01 picked, adding the 300,000 corner booth would pass the package price.
    await w.setProps({ selected: ['01'] })
    await g[4].trigger('click')
    expect(w.emitted('update:selected')).toHaveLength(1)
  })

  it('always lets a selected booth be unpicked, swaps on one-booth packages, and allows own held booths', async () => {
    // A101 is premium and no longer allowed, yet it is selected: unpicking must work.
    const w = mountMap({ selectable: true, maxSelect: 1, selected: ['A101'], allowedTypes: ['STANDARD', 'CORNER'], own: ['A102'] })
    const g = w.findAll('g.booth')
    await g[1].trigger('click')
    expect(w.emitted('update:selected')?.[0]).toEqual([[]])
    // With 01 picked, picking D120 on a one-booth package swaps instead of refusing.
    await w.setProps({ selected: ['01'] })
    await g[4].trigger('click')
    expect(w.emitted('update:selected')?.[1]).toEqual([['D120']])
    // A102 is held by this very reservation: pickable and not shown as someone else's hold.
    await w.setProps({ selected: [], allowedTypes: null })
    await g[2].trigger('click')
    expect(w.emitted('update:selected')?.[2]).toEqual([['A102']])
  })

  it('in admin mode any booth emits pick', async () => {
    const w = mountMap({ adminPick: true })
    await w.findAll('g.booth')[3].trigger('click')
    expect(w.emitted('pick')?.[0]?.[0]).toMatchObject({ code: 'B101' })
  })

  it('on the public plan, clicking a taken booth reveals its exhibitor and links to the company', async () => {
    const w = mount(BoothMap, { props: { booths: withExhibitors }, global: { plugins: [i18n], stubs: { RouterLink } } })
    expect(w.find('[data-testid="booth-find"]').exists()).toBe(true)
    expect(w.find('[data-testid="booth-exhibitor-card"]').exists()).toBe(false)
    // B101 is the sold booth with an exhibitor (4th booth).
    await w.findAll('g.booth')[3].trigger('click')
    const card = w.find('[data-testid="booth-exhibitor-card"]')
    expect(card.exists()).toBe(true)
    expect(card.text()).toContain('Dream Team Trading PLC')
    expect(w.find('[data-testid="booth-exhibitor-link"]').attributes('href')).toBe('/directory/developers/dream-team')
    // Clicking it again closes the card.
    await w.findAll('g.booth')[3].trigger('click')
    expect(w.find('[data-testid="booth-exhibitor-card"]').exists()).toBe(false)
  })

  it('searching a company highlights its booth and opens its card', async () => {
    const w = mount(BoothMap, { props: { booths: withExhibitors }, global: { plugins: [i18n], stubs: { RouterLink } } })
    await w.find('[data-testid="booth-find-input"]').setValue('dream')
    expect(w.findAll('g.booth')[3].classes()).toContain('highlighted')
    expect(w.find('[data-testid="booth-exhibitor-card"]').text()).toContain('Dream Team Trading PLC')
    await w.find('[data-testid="booth-find-input"]').setValue('nobody')
    expect(w.find('[data-testid="booth-find-none"]').exists()).toBe(true)
  })

  it('no find bar when no booth has an exhibitor', () => {
    expect(mountMap().find('[data-testid="booth-find"]').exists()).toBe(false)
  })

  it('lists each exhibitor once and jumps to its booth when a row is clicked', async () => {
    const two = withExhibitors.concat([
      { code: 'B102', block: 'B', col: 3, row: 2, boothType: 'STANDARD', sizeSqm: 9, status: 'SOLD', exhibitorName: 'Dream Team Trading PLC', exhibitorSlug: 'dream-team' }
    ])
    const w = mount(BoothMap, { props: { booths: two }, global: { plugins: [i18n], stubs: { RouterLink } } })
    const rows = w.findAll('[data-testid="booth-exhibitor-list"] button')
    // Dream Team holds two booths but appears as a single row.
    expect(rows).toHaveLength(1)
    expect(rows[0].text()).toContain('Dream Team Trading PLC')
    await rows[0].trigger('click')
    expect(w.find('[data-testid="booth-exhibitor-card"]').text()).toContain('Dream Team Trading PLC')
  })

  it('greys out booth types the package may not take', async () => {
    const w = mountMap({ selectable: true, maxSelect: 2, selected: [], allowedTypes: ['CORNER', 'STANDARD'] })
    const g = w.findAll('g.booth')
    expect(g[1].classes()).toContain('ineligible') // A101 is PREMIUM
    await g[1].trigger('click')
    expect(w.emitted('update:selected')).toBeUndefined()
    await g[4].trigger('click') // D120 is CORNER
    expect(w.emitted('update:selected')?.[0]).toEqual([['D120']])
  })
})
