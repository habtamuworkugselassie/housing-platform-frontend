import { computed, reactive } from 'vue'
import { readCompare, writeCompare, type MarketListing } from '../api/market.api'

/** Up to four listings picked for side-by-side comparison; shared across pages, kept per browser. */
const state = reactive<{ ids: string[]; items: Record<string, MarketListing> }>({ ids: readCompare(), items: {} })

export function useCompareTray() {
  const count = computed(() => state.ids.length)
  const isFull = computed(() => state.ids.length >= 4)

  function has(id: string) {
    return state.ids.includes(id)
  }

  function toggle(listing: MarketListing): 'added' | 'removed' | 'full' | 'otherCategory' {
    if (has(listing.id)) {
      state.ids = state.ids.filter((x) => x !== listing.id)
      delete state.items[listing.id]
      writeCompare(state.ids)
      return 'removed'
    }
    const first = state.ids.map((id) => state.items[id]).find(Boolean)
    if (first && first.categoryId !== listing.categoryId) return 'otherCategory'
    if (isFull.value) return 'full'
    state.ids = [...state.ids, listing.id]
    state.items[listing.id] = listing
    writeCompare(state.ids)
    return 'added'
  }

  function remember(listings: MarketListing[]) {
    for (const l of listings) if (state.ids.includes(l.id)) state.items[l.id] = l
  }

  function clear() {
    state.ids = []
    state.items = {}
    writeCompare([])
  }

  return { state, count, isFull, has, toggle, remember, clear }
}
