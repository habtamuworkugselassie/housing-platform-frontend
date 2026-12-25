/**
 * What the shared table asks for (`DataTable`'s `query` event), as the request the server's paged
 * endpoints take (Spring's page, size and sort), and a server's page as what the table shows.
 *
 *   const rows = ref([]), page = ref(0), total = ref(0)
 *   async function load(query) {
 *     const data = (await api.get('/admin/things', { params: pageParams(query) })).data
 *     ;({ rows: rows.value, page: page.value, total: total.value } = pageOf(data))
 *   }
 *   <DataTable server :rows="rows" :page="page" :total="total" @query="load" />
 *
 * `useServerTable` (shared/api/serverTable.js) does all of that for a screen.
 */
export function pageParams(query = {}, { searchParam = 'q' } = {}) {
  const params = { page: query.page ?? 0, size: query.size ?? 25 }
  if (query.sort) params.sort = `${query.sort},${query.dir === 'desc' ? 'desc' : 'asc'}`
  if (query.search) params[searchParam] = query.search
  for (const [key, value] of Object.entries(query.filters || {})) {
    if (value && typeof value === 'object') {
      // A range of numbers or of days: `100..500`, `2026-12-01..`, `..2026-12-31`.
      const from = value.from ?? ''
      const to = value.to ?? ''
      if (from !== '' || to !== '') params[key] = `${from}..${to}`
    } else if (value !== '' && value !== null && value !== undefined) params[key] = value
  }
  return params
}

/** A server's page (`content`, `number`, `totalPages`, `totalElements`), or a plain list. */
export function pageOf(data) {
  if (data && Array.isArray(data.content)) {
    // `tableFields`: what the server can filter and sort this list by (its `TableQuery`); the
    // table offers exactly that.
    return { rows: data.content, page: data.number ?? 0, totalPages: data.totalPages ?? 0, total: data.totalElements ?? data.content.length, fields: data.tableFields ?? null }
  }
  const rows = Array.isArray(data) ? data : []
  return { rows, page: 0, totalPages: 0, total: rows.length, fields: null }
}
