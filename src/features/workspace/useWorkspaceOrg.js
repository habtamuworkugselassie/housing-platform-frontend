import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { exhibitorApi } from '@/features/exhibitor/api/exhibitor.api'
import { portalKind } from './workspaceSections'

/**
 * The signed-in account's organization, loaded once per session for the portal shell and the
 * overview. `kind` picks the sidebar grouping and the overview content.
 */
export const useWorkspaceOrgStore = defineStore('workspaceOrg', () => {
  const org = ref(null)
  const loaded = ref(false)
  const loading = ref(false)

  const kind = computed(() => portalKind(org.value?.type || null))

  async function load(force = false) {
    if (loading.value || (loaded.value && !force)) return org.value
    loading.value = true
    try {
      org.value = await exhibitorApi.myOrganization()
    } catch {
      org.value = null
    } finally {
      loaded.value = true
      loading.value = false
    }
    return org.value
  }

  function reset() {
    org.value = null
    loaded.value = false
  }

  return { org, loaded, loading, kind, load, reset }
})
