import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import DataTable from './DataTable.vue'

const columns = [
  { key: 'name', label: 'Name' },
  { key: 'city', label: 'City', filter: 'select' },
  { key: 'price', label: 'Price', align: 'right' },
  { key: 'actions', label: '' }
]
const rows = [
  { id: 1, name: 'Merit Shops', city: 'Addis Ababa', price: 900 },
  { id: 2, name: 'Compass Villas', city: 'Adama', price: 1200 },
  { id: 3, name: 'Ovid Flats', city: 'Addis Ababa', price: 100 },
  { id: 4, name: 'Alpha Tower', city: null, price: null }
]
const names = (w: ReturnType<typeof mount>) => w.findAll('tbody tr').map((r) => r.findAll('td')[0].text())

describe('DataTable: the one table of the portals', () => {
  it('sorts on a column, both ways, with blank values last', async () => {
    const w = mount(DataTable, { props: { columns, rows } })
    expect(names(w)).toEqual(['Merit Shops', 'Compass Villas', 'Ovid Flats', 'Alpha Tower'])
    await w.get('[data-testid="table-sort-name"]').trigger('click')
    expect(names(w)).toEqual(['Alpha Tower', 'Compass Villas', 'Merit Shops', 'Ovid Flats'])
    await w.get('[data-testid="table-sort-price"]').trigger('click')
    expect(names(w)).toEqual(['Ovid Flats', 'Merit Shops', 'Compass Villas', 'Alpha Tower'])
    await w.get('[data-testid="table-sort-price"]').trigger('click')
    expect(names(w)).toEqual(['Compass Villas', 'Merit Shops', 'Ovid Flats', 'Alpha Tower'])
    // A column of buttons is not sorted.
    expect(w.find('[data-testid="table-sort-actions"]').exists()).toBe(false)
  })

  it('searches every column and filters on one, and can be cleared', async () => {
    const w = mount(DataTable, { props: { columns, rows } })
    await w.get('[data-testid="table-search"]').setValue('villa')
    expect(names(w)).toEqual(['Compass Villas'])
    await w.get('[data-testid="table-clear"]').trigger('click')
    // The select offers the values the rows hold.
    expect(w.get('[data-testid="table-filter-city"]').findAll('option').map((o) => o.text())).toEqual(['All', 'Adama', 'Addis Ababa'])
    await w.get('[data-testid="table-filter-city"]').setValue('Addis Ababa')
    expect(names(w)).toEqual(['Merit Shops', 'Ovid Flats'])
    await w.get('[data-testid="table-search"]').setValue('zzz')
    expect(w.get('[data-testid="table-empty"]').text()).toContain('No rows match.')
  })

  it('pages what it was given, with a choice of rows per page', async () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ id: i, name: `Row ${String(i).padStart(2, '0')}`, city: 'Adama', price: i }))
    const w = mount(DataTable, { props: { columns, rows: many } })
    expect(w.findAll('tbody tr')).toHaveLength(25)
    expect(w.get('[data-testid="table-count"]').text()).toBe('1–25 of 60')
    await w.get('[data-testid="table-next"]').trigger('click')
    expect(names(w)[0]).toBe('Row 25')
    expect(w.get('[data-testid="table-page"]').text()).toBe('2 / 3')
    await w.get('[data-testid="table-page-size"]').setValue('50')
    expect(w.findAll('tbody tr')).toHaveLength(50)
    expect(w.get('[data-testid="table-page"]').text()).toBe('1 / 2')
  })

  it('leaves the work to the server when asked, and says what the reader wants', async () => {
    vi.useFakeTimers()
    try {
      const w = mount(DataTable, { props: { columns, rows, server: true, page: 0, total: 240, pageSize: 25 } })
      // The rows are shown as they came: the server sorted them.
      expect(names(w)[0]).toBe('Merit Shops')
      await w.get('[data-testid="table-sort-name"]').trigger('click')
      expect(names(w)[0]).toBe('Merit Shops')
      expect(w.emitted('query')!.at(-1)![0]).toMatchObject({ page: 0, size: 25, sort: 'name', dir: 'asc' })
      await w.get('[data-testid="table-next"]').trigger('click')
      expect(w.emitted('query')!.at(-1)![0]).toMatchObject({ page: 1, sort: 'name' })
      await w.get('[data-testid="table-search"]').setValue('merit')
      vi.advanceTimersByTime(300)
      expect(w.emitted('query')!.at(-1)![0]).toMatchObject({ page: 0, search: 'merit' })
      expect(w.get('[data-testid="table-page"]').text()).toBe('1 / 10')
    } finally {
      vi.useRealTimers()
    }
  })

  it('still works for a screen that only pages on the server', async () => {
    const w = mount(DataTable, { props: { columns, rows, page: 1, totalPages: 4, total: 80 } })
    await w.get('[data-testid="table-next"]').trigger('click')
    expect(w.emitted('page')![0]).toEqual([2])
    expect(w.find('[data-testid="table-page-size"]').exists()).toBe(false)
  })

  it('draws a cell from the screen’s slot, opens a row on a click, and shows loading, empty and error', async () => {
    const w = mount(DataTable, {
      props: { columns, rows, clickable: true, tone: 'plain' },
      slots: { 'cell-actions': '<button class="edit">Edit</button>', 'cell-price': '<b class="money">{{ params.value }}</b>' }
    })
    await w.findAll('tbody tr')[0].findAll('td')[0].trigger('click')
    expect(w.emitted('row-click')![0][0]).toMatchObject({ id: 1 })
    await w.find('button.edit').trigger('click')
    expect(w.emitted('row-click')).toHaveLength(1)
    await w.setProps({ rows: [], emptyText: 'No orders yet.' })
    expect(w.get('[data-testid="table-empty"]').text()).toBe('No orders yet.')
    await w.setProps({ loading: true, error: 'Could not load.' })
    expect(w.find('[data-testid="table-loading"]').exists()).toBe(true)
    expect(w.get('[data-testid="table-error"]').text()).toBe('Could not load.')
  })

  it('lets the reader hide columns and change their order, keeps Actions, and remembers the choice', async () => {
    window.localStorage.clear()
    const heads = (w: ReturnType<typeof mount>) => w.findAll('thead th').map((h) => h.text().replace(/[▲▼↕]/g, '').trim())
    const w = mount(DataTable, { props: { columns, rows, storageKey: 'orgs' } })
    expect(heads(w)).toEqual(['Name', 'City', 'Price', ''])

    await w.get('[data-testid="table-columns"]').trigger('click')
    // The column of buttons is not offered: it always stays.
    expect(w.find('[data-testid="table-column-show-actions"]').exists()).toBe(false)
    await w.get('[data-testid="table-column-show-city"]').setValue(false)
    expect(heads(w)).toEqual(['Name', 'Price', ''])
    // Its filter goes with it.
    expect(w.find('[data-testid="table-filter-city"]').exists()).toBe(false)
    await w.get('[data-testid="table-column-up-price"]').trigger('click')
    await w.get('[data-testid="table-column-up-price"]').trigger('click')
    expect(heads(w)).toEqual(['Price', 'Name', ''])
    expect(w.findAll('tbody tr')[0].findAll('td').map((c) => c.text())).toEqual(['900', 'Merit Shops', '—'])

    // The same table opened again shows the same choice; another table is not touched.
    expect(heads(mount(DataTable, { props: { columns, rows, storageKey: 'orgs' } }))).toEqual(['Price', 'Name', ''])
    expect(heads(mount(DataTable, { props: { columns, rows, storageKey: 'users' } }))).toEqual(['Name', 'City', 'Price', ''])

    // The last column cannot be removed, and everything can be put back.
    await w.get('[data-testid="table-column-show-name"]').setValue(false)
    expect((w.get('[data-testid="table-column-show-price"]').element as HTMLInputElement).disabled).toBe(true)
    await w.get('[data-testid="table-columns-reset"]').trigger('click')
    expect(heads(w)).toEqual(['Name', 'City', 'Price', ''])
    expect(window.localStorage.getItem('table-columns:orgs')).toBeNull()
  })

  it('offers every other field of the record as a column the reader can add', async () => {
    window.localStorage.clear()
    const people = [
      { id: 'u1', name: 'Meron', email: 'm@x.et', phoneNumber: '+251911000000', emailVerified: true, createdAt: '2026-12-01T08:30:00', roles: ['ADMIN', 'AGENT'], passwordHash: 'x', organization: { id: 'o1', name: 'Merit Properties' }, media: [{ url: 'a.png' }] },
      { id: 'u2', name: 'Sara', email: 's@x.et', phoneNumber: null, emailVerified: false, createdAt: null, roles: [], passwordHash: 'y', organization: null, media: [] }
    ]
    const cols = [{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'actions', label: 'Actions', sortable: false }]
    const heads = (w: ReturnType<typeof mount>) => w.findAll('thead th').map((h) => h.text().replace(/[▲▼↕]/g, '').trim())
    const w = mount(DataTable, { props: { columns: cols, rows: people, storageKey: 'people' } })
    // Nothing is added until the reader asks.
    expect(heads(w)).toEqual(['Name', 'Email', 'Actions'])

    await w.get('[data-testid="table-columns"]').trigger('click')
    const offered = w.findAll('[data-testid^="table-column-show-"]').map((c) => c.attributes('data-testid')!.replace('table-column-show-', ''))
    // Every field the server sent, one level into a record inside the record; never a secret, never a list of records.
    expect(offered).toEqual(['name', 'email', 'id', 'phoneNumber', 'emailVerified', 'createdAt', 'roles', 'organization.id', 'organization.name'])

    await w.get('[data-testid="table-column-show-phoneNumber"]').setValue(true)
    await w.get('[data-testid="table-column-show-emailVerified"]').setValue(true)
    await w.get('[data-testid="table-column-show-organization.name"]').setValue(true)
    await w.get('[data-testid="table-column-show-roles"]').setValue(true)
    // Added fields come before Actions, which stays last.
    expect(heads(w)).toEqual(['Name', 'Email', 'Phone number', 'Email verified', 'Roles', 'Organization name', 'Actions'])
    const cells = w.findAll('tbody tr')[0].findAll('td').map((c) => c.text())
    expect(cells.slice(2, 6)).toEqual(['+251911000000', 'Yes', 'ADMIN, AGENT', 'Merit Properties'])
    expect(w.findAll('tbody tr')[1].findAll('td').map((c) => c.text()).slice(2, 6)).toEqual(['—', 'No', '—', '—'])

    // An added field sorts and is searched like any column, and is remembered.
    await w.get('[data-testid="table-search"]').setValue('merit')
    expect(w.findAll('tbody tr')).toHaveLength(1)
    expect(heads(mount(DataTable, { props: { columns: cols, rows: people, storageKey: 'people' } }))).toContain('Organization name')

    await w.get('[data-testid="table-search"]').setValue('')
    await w.get('[data-testid="table-columns-reset"]').trigger('click')
    expect(heads(w)).toEqual(['Name', 'Email', 'Actions'])
  })
})
