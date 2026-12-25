import { computed, ref } from 'vue'
import { pageOf, pageParams } from '@/shared/api/pageQuery'
import { tr } from '@/i18n/autoText'

/**
 * A list the server searches, filters, sorts and pages, for the shared table:
 *
 *   const { table, load } = useServerTable((params) => adminApi.things(params), { sort: { key: 'createdAt', dir: 'desc' } })
 *   onMounted(() => load())
 *   <DataTable v-bind="table" :columns="columns" @query="load" />
 *
 * Take `table` out as its own name, as above: a page unwraps it only then.
 *
 * `fetch(params, query)` gets the request the server's paged lists take (`page`, `size`, `sort`,
 * `q`, a parameter per filter) and returns the server's page. `extra()` adds what the screen asks
 * for itself (a tab, a status the server reads its own way). `load()` with nothing reads the
 * same page again, after a row changed; `load({ page: 0 })` starts over, after the screen's
 * own filter changed.
 */
export function useServerTable(fetch, { size = 25, sort = null, extra = null, failed = '' } = {}) {
  const rows = ref([])
  const page = ref(0)
  const total = ref(0)
  const fields = ref(null)
  const loading = ref(false)
  const error = ref('')
  let asked = { page: 0, size, sort: sort?.key || null, dir: sort?.dir || 'asc', search: '', filters: {} }
  let turn = 0

  async function load(query) {
    if (query) asked = { ...asked, ...query }
    const mine = ++turn
    loading.value = true
    error.value = ''
    try {
      const params = { ...pageParams(asked), ...clean(extra ? extra() : {}) }
      const answer = await fetch(params, asked)
      const got = pageOf(answer)
      // An answer that comes back after a newer question is not shown.
      if (mine !== turn) return
      // The last row of the last page was dealt with: show the page before it.
      // The page the server says it sent, when it says.
      asked.page = typeof answer?.number === 'number' ? answer.number : asked.page
      if (!got.rows.length && asked.page > 0) return load({ page: asked.page - 1 })
      rows.value = got.rows
      page.value = asked.page
      total.value = got.total
      if (got.fields) fields.value = got.fields
    } catch (e) {
      if (mine !== turn) return
      rows.value = []
      total.value = 0
      // The server's own words; else the screen's; else what went wrong before the server answered.
      error.value = e?.response?.data?.message || failed || (e?.response ? '' : e?.message) || tr('Could not load')
    } finally {
      if (mine === turn) loading.value = false
    }
  }

  /** What the table needs, in one bind. */
  const table = computed(() => ({
    server: true,
    rows: rows.value,
    page: page.value,
    total: total.value,
    loading: loading.value,
    error: error.value,
    pageSize: size,
    initialSort: sort,
    serverFields: fields.value
  }))
  return { rows, page, total, fields, loading, error, load, table }
}

function clean(params) {
  const out = {}
  for (const [key, value] of Object.entries(params || {})) {
    if (value !== '' && value !== null && value !== undefined) out[key] = value
  }
  return out
}
