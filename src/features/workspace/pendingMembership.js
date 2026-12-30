import { ref } from 'vue'
import { joinRequestsApi } from './api/joinRequests.api'

/**
 * The signed-in user's pending request to join a company, or null. While it is set the server keeps
 * the account read-only (it may still edit its own profile), so screens show the company but not its
 * edit buttons. Loaded by `WorkspaceLayout`; any failure leaves it null.
 */
export const pendingJoinRequest = ref(null)

export function loadPendingJoinRequest() {
  return joinRequestsApi
    .mine()
    .then((r) => (pendingJoinRequest.value = r))
    .catch(() => {})
}
