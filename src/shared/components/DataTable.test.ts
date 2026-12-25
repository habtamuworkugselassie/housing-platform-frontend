import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import DataTable from './DataTable.vue'
import * as tableExport from '@/shared/utils/tableExport'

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
const names = (w: ReturnType<typeof mount>) => w.findAll('tbody tr').map((r) => r.findAll('td:not(.rtable-number)')[0].text())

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
    expect(w.get('[data-testid="table-count"]').text()).toBe('Showing 1 to 25 of 60 entries')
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
    await w.findAll('tbody tr')[0].findAll('td:not(.rtable-number)')[0].trigger('click')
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
    const heads = (w: ReturnType<typeof mount>) => w.findAll('thead th:not([data-testid="table-number-head"])').map((h) => h.text().replace(/[▲▼↕]/g, '').trim())
    const w = mount(DataTable, { props: { columns, rows, storageKey: 'orgs' } })
    expect(heads(w)).toEqual(['Name', 'City', 'Price', 'Actions'])

    await w.get('[data-testid="table-columns"]').trigger('click')
    // The column of buttons is not offered: it always stays.
    expect(w.find('[data-testid="table-column-show-actions"]').exists()).toBe(false)
    await w.get('[data-testid="table-column-show-city"]').setValue(false)
    expect(heads(w)).toEqual(['Name', 'Price', 'Actions'])
    // Its filter goes with it.
    expect(w.find('[data-testid="table-filter-city"]').exists()).toBe(false)
    await w.get('[data-testid="table-column-up-price"]').trigger('click')
    await w.get('[data-testid="table-column-up-price"]').trigger('click')
    expect(heads(w)).toEqual(['Price', 'Name', 'Actions'])
    expect(w.findAll('tbody tr')[0].findAll('td:not(.rtable-number)').map((c) => c.text())).toEqual(['900', 'Merit Shops', ''])

    // The same table opened again shows the same choice; another table is not touched.
    expect(heads(mount(DataTable, { props: { columns, rows, storageKey: 'orgs' } }))).toEqual(['Price', 'Name', 'Actions'])
    expect(heads(mount(DataTable, { props: { columns, rows, storageKey: 'users' } }))).toEqual(['Name', 'City', 'Price', 'Actions'])

    // The last column cannot be removed, and everything can be put back.
    await w.get('[data-testid="table-column-show-name"]').setValue(false)
    expect((w.get('[data-testid="table-column-show-price"]').element as HTMLInputElement).disabled).toBe(true)
    await w.get('[data-testid="table-columns-reset"]').trigger('click')
    expect(heads(w)).toEqual(['Name', 'City', 'Price', 'Actions'])
    expect(window.localStorage.getItem('table-columns:orgs')).toBeNull()
  })

  it('offers every other field of the record as a column the reader can add', async () => {
    window.localStorage.clear()
    const people = [
      { id: 'u1', name: 'Meron', email: 'm@x.et', phoneNumber: '+251911000000', emailVerified: true, createdAt: '2026-12-01T08:30:00', roles: ['ADMIN', 'AGENT'], passwordHash: 'x', organization: { id: 'o1', name: 'Merit Properties' }, media: [{ url: 'a.png' }] },
      { id: 'u2', name: 'Sara', email: 's@x.et', phoneNumber: null, emailVerified: false, createdAt: null, roles: [], passwordHash: 'y', organization: null, media: [] }
    ]
    const cols = [{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'actions', label: 'Actions', sortable: false }]
    const heads = (w: ReturnType<typeof mount>) => w.findAll('thead th:not([data-testid="table-number-head"])').map((h) => h.text().replace(/[▲▼↕]/g, '').trim())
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
    const cells = w.findAll('tbody tr')[0].findAll('td:not(.rtable-number)').map((c) => c.text())
    expect(cells.slice(2, 6)).toEqual(['+251911000000', 'Yes', 'ADMIN, AGENT', 'Merit Properties'])
    expect(w.findAll('tbody tr')[1].findAll('td:not(.rtable-number)').map((c) => c.text()).slice(2, 6)).toEqual(['—', 'No', '—', '—'])

    // An added field sorts and is searched like any column, and is remembered.
    await w.get('[data-testid="table-search"]').setValue('merit')
    expect(w.findAll('tbody tr')).toHaveLength(1)
    expect(heads(mount(DataTable, { props: { columns: cols, rows: people, storageKey: 'people' } }))).toContain('Organization name')

    await w.get('[data-testid="table-search"]').setValue('')
    await w.get('[data-testid="table-columns-reset"]').trigger('click')
    expect(heads(w)).toEqual(['Name', 'Email', 'Actions'])
  })

  // What a reader expects of a data table anywhere (the owner's reference: am-central's tables).
  it('numbers the rows across pages, says how many there are, and offers every page by its number', async () => {
    const many = Array.from({ length: 240 }, (_, i) => ({ id: i, name: `Row ${String(i).padStart(3, '0')}`, city: i % 2 ? 'Adama' : 'Bahir Dar', price: i }))
    const w = mount(DataTable, { props: { columns, rows: many } })
    const numbers = () => w.findAll('[data-testid="table-number"]').map((c) => c.text())
    expect(w.get('[data-testid="table-number-head"]').text()).toBe('#')
    expect(numbers().slice(0, 3)).toEqual(['1', '2', '3'])
    // First, the pages around this one, a gap, the last.
    const offered = () => w.findAll('[data-testid^="table-page-"]').filter((b) => /table-page-\d+$/.test(b.attributes('data-testid')!)).map((b) => b.text())
    expect(offered()).toEqual(['1', '2', '3', '4', '10'])
    await w.get('[data-testid="table-page-4"]').trigger('click')
    expect(numbers()[0]).toBe('76')
    expect(w.get('[data-testid="table-count"]').text()).toBe('Showing 76 to 100 of 240 entries')
    expect(w.get('[data-testid="table-page-4"]').attributes('aria-current')).toBe('page')
    expect(offered()).toEqual(['1', '3', '4', '5', '10'])
    await w.get('[data-testid="table-last"]').trigger('click')
    expect(w.get('[data-testid="table-count"]').text()).toBe('Showing 226 to 240 of 240 entries')
    expect((w.get('[data-testid="table-next"]').element as HTMLButtonElement).disabled).toBe(true)
    await w.get('[data-testid="table-first"]').trigger('click')
    expect(numbers()[0]).toBe('1')
    // Narrowed, it says from how many.
    await w.get('[data-testid="table-search"]').setValue('Row 00')
    expect(w.get('[data-testid="table-count"]').text()).toBe('Showing 1 to 10 of 10 entries (filtered from 240 entries)')
  })

  it('shows the count under a short list too, with no pager when there is one page', () => {
    const w = mount(DataTable, { props: { columns, rows } })
    expect(w.get('[data-testid="table-count"]').text()).toBe('Showing 1 to 4 of 4 entries')
    expect(w.find('[data-testid="table-pager"]').exists()).toBe(false)
    // The server's page is numbered on from where the last one stopped.
    const paged = mount(DataTable, { props: { columns, rows, server: true, page: 2, total: 240, pageSize: 25 } })
    expect(paged.findAll('[data-testid="table-number"]').map((c) => c.text())).toEqual(['51', '52', '53', '54'])
    expect(paged.get('[data-testid="table-count"]').text()).toBe('Showing 51 to 54 of 240 entries')
  })

  it('exports what the reader sees: every narrowed row, the shown columns, never the buttons', async () => {
    window.localStorage.clear()
    const download = vi.spyOn(tableExport, 'download').mockImplementation(() => {})
    const print = vi.spyOn(tableExport, 'printSheet').mockImplementation(() => {})
    const copy = vi.spyOn(tableExport, 'copyText').mockResolvedValue(true)
    const many = Array.from({ length: 30 }, (_, i) => ({ id: i, name: `Row ${String(i).padStart(2, '0')}`, city: i < 28 ? 'Adama' : 'Gondar', price: i * 10 }))
    const cols = [
      { key: 'name', label: 'Name' },
      { key: 'city', label: 'City', filter: 'select' },
      { key: 'price', label: 'Price', exportValue: (r: any) => `ETB ${r.price}` },
      { key: 'photo', label: 'Photo', export: false },
      { key: 'actions', label: 'Actions' }
    ]
    const w = mount(DataTable, { props: { columns: cols, rows: many, title: 'Buildings', pageSize: 10, allFields: false }, attachTo: document.body })
    await w.get('[data-testid="table-filter-city"]').setValue('Adama')
    await w.get('[data-testid="table-export"]').trigger('click')
    expect(w.findAll('[data-testid="table-export-menu"] button').map((b) => b.text())).toEqual(['Copy', 'CSV', 'Excel', 'Print'])
    expect(w.get('[data-testid="table-export-menu"]').text()).toContain('All 28 rows that match')
    await w.get('[data-testid="table-export-csv"]').trigger('click')
    const [csv, name, type] = download.mock.calls[0] as [string, string, string]
    expect(name).toMatch(/^Buildings \d{4}-\d{2}-\d{2}\.csv$/)
    expect(type).toContain('text/csv')
    const lines = csv.replace('\ufeff', '').trim().split('\r\n')
    // All 28 rows of the filter, not the 10 on the page; no Photo, no Actions.
    expect(lines).toHaveLength(29)
    expect(lines[0]).toBe('#,Name,City,Price')
    expect(lines[1]).toBe('1,Row 00,Adama,ETB 0')
    expect(lines[28]).toBe('28,Row 27,Adama,ETB 270')
    // The menu closed; the other ways take the same sheet.
    expect(w.find('[data-testid="table-export-menu"]').exists()).toBe(false)
    await w.get('[data-testid="table-export"]').trigger('click')
    await w.get('[data-testid="table-export-excel"]').trigger('click')
    expect((download.mock.calls[1] as any[])[1]).toMatch(/\.xlsx$/)
    expect((download.mock.calls[1] as any[])[0]).toBeInstanceOf(Uint8Array)
    await w.get('[data-testid="table-export"]').trigger('click')
    await w.get('[data-testid="table-export-print"]').trigger('click')
    expect((print.mock.calls[0] as any[])[0].lines).toHaveLength(28)
    expect((print.mock.calls[0] as any[])[1]).toBe('Buildings')
    await w.get('[data-testid="table-export"]').trigger('click')
    await w.get('[data-testid="table-export-copy"]').trigger('click')
    expect((copy.mock.calls[0] as any[])[0].split('\n')[0]).toBe('#\tName\tCity\tPrice')
    // A hidden column is not exported.
    await w.get('[data-testid="table-columns"]').trigger('click')
    await w.get('[data-testid="table-column-show-city"]').setValue(false)
    await w.get('[data-testid="table-export"]').trigger('click')
    await w.get('[data-testid="table-export-csv"]').trigger('click')
    expect((download.mock.calls[2] as any[])[0]).toContain('#,Name,Price\r\n')
    w.unmount()
    vi.restoreAllMocks()
  })

  it('gives every column a filter of the kind its values call for, with nothing asked of the screen', async () => {
    window.localStorage.clear()
    const cols = [
      { key: 'name', label: 'Name' },
      { key: 'status', label: 'Status' },
      { key: 'price', label: 'Price' },
      { key: 'createdAt', label: 'Created' },
      { key: 'verified', label: 'Verified' },
      { key: 'actions', label: 'Actions', sortable: false, searchable: false }
    ]
    const list = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      name: `Building ${i}`,
      status: i % 3 === 0 ? 'PENDING_REVIEW' : 'APPROVED',
      price: i * 100,
      createdAt: `2026-12-${String(i + 1).padStart(2, '0')}T09:00:00`,
      verified: i < 5
    }))
    const w = mount(DataTable, { props: { columns: cols, rows: list, storageKey: 'filters', allFields: false } })
    const count = () => w.get('[data-testid="table-count"]').text()
    expect(w.find('[data-testid="table-filters-panel"]').exists()).toBe(false)
    await w.get('[data-testid="table-filters"]').trigger('click')
    // A choice for a status and a yes/no, ranges for a number and a date, words for a name; none for the buttons.
    expect(w.get('[data-testid="table-filter-status"]').findAll('option').map((o) => o.text())).toEqual(['All', 'Approved', 'Pending review'])
    expect(w.get('[data-testid="table-filter-verified"]').findAll('option').map((o) => o.text())).toEqual(['All', 'No', 'Yes'])
    expect(w.get('[data-testid="table-filter-price-from"]').attributes('type')).toBe('number')
    expect(w.get('[data-testid="table-filter-createdAt-to"]').attributes('type')).toBe('date')
    expect(w.get('[data-testid="table-filter-name"]').attributes('type')).toBe('search')
    expect(w.find('[data-testid="table-filter-actions"]').exists()).toBe(false)

    await w.get('[data-testid="table-filter-status"]').setValue('PENDING_REVIEW')
    expect(count()).toBe('Showing 1 to 7 of 7 entries (filtered from 20 entries)')
    // Filters narrow together.
    await w.get('[data-testid="table-filter-price-from"]').setValue('600')
    await w.get('[data-testid="table-filter-price-to"]').setValue('1500')
    expect(w.findAll('tbody tr').map((r) => r.findAll('td:not(.rtable-number)')[0].text())).toEqual(['Building 6', 'Building 9', 'Building 12', 'Building 15'])
    await w.get('[data-testid="table-filter-createdAt-from"]').setValue('2026-12-10')
    await w.get('[data-testid="table-filter-createdAt-to"]').setValue('2026-12-13')
    expect(w.findAll('tbody tr')).toHaveLength(2)
    expect(w.get('[data-testid="table-filters-count"]').text()).toBe('(3)')
    await w.get('[data-testid="table-filters-clear"]').trigger('click')
    expect(count()).toBe('Showing 1 to 20 of 20 entries')
    await w.get('[data-testid="table-filter-verified"]').setValue('true')
    expect(w.findAll('tbody tr')).toHaveLength(5)
    await w.get('[data-testid="table-clear"]').trigger('click')
    await w.get('[data-testid="table-filter-name"]').setValue('ing 1')
    expect(w.findAll('tbody tr')).toHaveLength(11)
  })

  it('offers only the filters the screen names when the server does the work', () => {
    const cols = [{ key: 'name', label: 'Name' }, { key: 'status', label: 'Status', filter: 'select', options: [{ value: 'A', label: 'Approved' }] }]
    const w = mount(DataTable, { props: { columns: cols, rows: [{ id: 1, name: 'x', status: 'A' }], server: true, total: 1 } })
    expect(w.find('[data-testid="table-filters"]').exists()).toBe(false)
    expect(w.find('[data-testid="table-filter-status"]').exists()).toBe(true)
  })

  it('takes its filters and sorts from what the server says it can do', async () => {
    vi.useFakeTimers()
    try {
      const cols = [
        { key: 'name', label: 'Name' },
        { key: 'status', label: 'Status' },
        { key: 'amount', label: 'Amount', serverKey: 'loanAmountEtb' },
        { key: 'createdAt', label: 'Created' },
        { key: 'company', label: 'Company' },
        { key: 'actions', label: 'Actions' }
      ]
      const serverFields = { name: 'text', status: ['PENDING', 'APPROVED'], loanAmountEtb: 'number', createdAt: 'date', verified: 'boolean' }
      const w = mount(DataTable, { props: { columns: cols, rows: [{ id: 1, name: 'x', status: 'PENDING', amount: 5, company: 'Merit', verified: true }], server: true, total: 1, serverFields, storageKey: 'srv' } })
      // A column the screen composed has no sort and no filter: the server has no such field.
      expect(w.find('[data-testid="table-sort-company"]').exists()).toBe(false)
      expect(w.find('[data-testid="table-sort-amount"]').exists()).toBe(true)
      await w.get('[data-testid="table-filters"]').trigger('click')
      expect(w.find('[data-testid="table-filter-company"]').exists()).toBe(false)
      // Every choice the server has, not only those on this page.
      expect(w.get('[data-testid="table-filter-status"]').findAll('option').map((o) => o.text())).toEqual(['All', 'Pending', 'Approved'])
      await w.get('[data-testid="table-filter-status"]').setValue('APPROVED')
      expect(w.emitted('query')!.at(-1)![0]).toMatchObject({ page: 0, filters: { status: 'APPROVED' } })
      // Asked by the server's own name for the field, once the reader pauses.
      await w.get('[data-testid="table-filter-amount-from"]').setValue('100')
      await w.get('[data-testid="table-filter-amount-to"]').setValue('500')
      const before = w.emitted('query')!.length
      vi.advanceTimersByTime(300)
      expect(w.emitted('query')!.length).toBe(before + 1)
      expect(w.emitted('query')!.at(-1)![0].filters).toEqual({ status: 'APPROVED', loanAmountEtb: { from: '100', to: '500' } })
      await w.get('[data-testid="table-sort-amount"]').trigger('click')
      expect(w.emitted('query')!.at(-1)![0]).toMatchObject({ sort: 'loanAmountEtb', dir: 'asc' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('names the column of buttons Actions and wraps the buttons for their one format', () => {
    const w = mount(DataTable, { props: { columns, rows }, slots: { 'cell-actions': '<button class="whatever">View</button>' } })
    expect(w.findAll('thead th').at(-1)!.text()).toBe('Actions')
    expect(w.findAll('thead th').at(-1)!.classes()).toContain('text-right')
    expect(w.find('[data-testid="table-sort-actions"]').exists()).toBe(false)
    const cell = w.findAll('tbody tr')[0].find('[data-testid="table-actions"]')
    expect(cell.classes()).toContain('dt-actions')
    expect(cell.find('button').text()).toBe('View')
  })
})
