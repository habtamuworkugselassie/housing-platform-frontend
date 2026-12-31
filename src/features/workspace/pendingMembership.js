import { computed, ref } from 'vue'
import { joinRequestsApi } from './api/joinRequests.api'
import { useAuthStore } from '@/features/auth'

/**
 * The signed-in user's pending request to join a company, or null. While it is set the server keeps
 * the account read-only (it may still edit its own profile), so screens show the company but not its
 * edit buttons. Loaded by `WorkspaceLayout` when a page opens and when the tab comes back into view,
 * so an approval opens the workspace without reloading the site; any failure leaves it null.
 */
export const pendingJoinRequest = ref(null)

/** The account the last answer was for: until it is the signed-in one, the answer is not known. */
const answeredFor = ref(null)

/**
 * Whether the workspace is read-only: a pending request, or, for an account linked to a company
 * (only such an account can have one), no answer yet, so no button shows before the server would
 * refuse it. While it is asked again the last answer stands.
 */
export const membershipReadOnly = computed(() => {
  if (pendingJoinRequest.value) return true
  const user = useAuthStore().user
  return Boolean(user?.organizationId) && answeredFor.value !== (user.id ?? user.email)
})

export function loadPendingJoinRequest() {
  const user = useAuthStore().user
  const who = user?.id ?? user?.email
  return joinRequestsApi
    .mine()
    .then((r) => (pendingJoinRequest.value = r))
    .catch(() => (pendingJoinRequest.value = null))
    .finally(() => (answeredFor.value = who))
}
