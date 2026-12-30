import { computed, reactive } from 'vue'

/**
 * Up to four properties picked for side-by-side comparison. The list is kept in the browser and
 * shared across pages, the same way saved properties and the market's compare tray are. No account
 * is needed. Mirrors `market/composables/useCompareTray.ts` for properties.
 */
const KEY = 'ebc.compare.properties'
const MAX = 4

function read(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return Array.isArray(raw) ? raw.map(String).slice(0, MAX) : []
  } catch {
    return []
  }
}
function write(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX)))
  } catch {
    /* still kept for this visit */
  }
}

type Property = { id: string | number; [key: string]: unknown }

const state = reactive<{ ids: string[]; items: Record<string, Property> }>({ ids: read(), items: {} })

export function usePropertyCompare() {
  const count = computed(() => state.ids.length)
  const isFull = computed(() => state.ids.length >= MAX)

  const has = (id: string | number) => state.ids.includes(String(id))

  /** Adds or removes; returns what happened so the caller can tell the visitor. */
  function toggle(property: Property): 'added' | 'removed' | 'full' {
    const id = String(property.id)
    if (has(id)) {
      state.ids = state.ids.filter((x) => x !== id)
      delete state.items[id]
      write(state.ids)
      return 'removed'
    }
    if (isFull.value) return 'full'
    state.ids = [...state.ids, id]
    state.items[id] = property
    write(state.ids)
    return 'added'
  }

  /** Keep the full records for ids already chosen, so the tray can show their thumbnails. */
  function remember(properties: Property[]) {
    for (const p of properties) if (state.ids.includes(String(p.id))) state.items[String(p.id)] = p
  }

  function clear() {
    state.ids = []
    state.items = {}
    write([])
  }

  return { state, count, isFull, MAX, has, toggle, remember, clear }
}
