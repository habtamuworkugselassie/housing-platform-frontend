/**
 * Saved properties (the heart on a property page).
 *
 * Saving needs no account and stays in this browser. When someone signs in:
 *  - the first time in this browser, what they saved as a visitor is added to their account, and
 *    what their account already holds is added here;
 *  - afterwards the account is the list: a property removed on another device goes here too.
 * A change the server could not be told is kept and sent at the next sync. Signing out empties
 * the browser's list, so the next person to use it does not inherit it. The mobile app does the
 * same (saved_properties_provider.dart), against the same account list (`/favorites`).
 */
import { ref, watch } from 'vue'
import api from '@/shared/api/client'

const KEY = 'housing_platform_favorites'
const USER_KEY = 'housing_platform_favorites_user'
const PENDING_KEY = 'housing_platform_favorites_pending'

function read(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null')
    return value ?? fallback
  } catch {
    return fallback
  }
}
function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* still saved for this visit */
  }
}

/** The saved property ids, most recently saved first. */
export const savedIds = ref(read(KEY, []).map(String))
/** Changes the server has not been told yet: { id: true (saved) | false (removed) }. */
let pending = read(PENDING_KEY, {})
let userId = null

export const favoritesServer = {
  list: async () => ((await api.get('/favorites')).data || []).map((p) => String(p.id)),
  add: async (id) => {
    await api.post(`/favorites/${id}`)
  },
  remove: async (id) => {
    await api.delete(`/favorites/${id}`)
  }
}

function keep(ids) {
  savedIds.value = ids
  write(KEY, ids)
}

/** Tells the server; a change it could not be told waits for the next sync. */
async function tell(id, saved) {
  try {
    await (saved ? favoritesServer.add(id) : favoritesServer.remove(id))
    delete pending[id]
  } catch {
    pending[id] = saved
  }
  write(PENDING_KEY, pending)
}

export const isSaved = (id) => savedIds.value.includes(String(id))

/** Saves or un-saves; returns true when the property is now saved. */
export function toggleSaved(rawId) {
  const id = String(rawId)
  const saved = !savedIds.value.includes(id)
  keep(saved ? [id, ...savedIds.value] : savedIds.value.filter((x) => x !== id))
  if (userId) tell(id, saved)
  return saved
}

/** Matches this browser's list with the account's. Does nothing for a visitor or while offline. */
export async function syncSaved() {
  const account = userId
  if (!account) return
  let server
  try {
    server = await favoritesServer.list()
  } catch {
    return // offline, or the session ended: the browser's list stands until next time
  }
  if (userId !== account) return
  const local = savedIds.value
  let wanted
  if (read(USER_KEY, null) !== account) {
    // A visitor's saves join the account; nothing is taken away from either side.
    for (const id of local) if (!server.includes(id)) await tell(id, true)
    wanted = [...local, ...server.filter((id) => !local.includes(id))]
  } else {
    // The account is the list, apart from what the server has not been told yet.
    const waiting = { ...pending }
    for (const [id, saved] of Object.entries(waiting)) await tell(id, saved)
    const result = new Set(server)
    for (const [id, saved] of Object.entries(waiting)) saved ? result.add(id) : result.delete(id)
    wanted = [...local.filter((id) => result.has(id)), ...[...result].filter((id) => !local.includes(id))]
  }
  if (userId !== account) return
  keep(wanted)
  write(USER_KEY, account)
}

/** Called when the signed-in account changes; null for a visitor. */
export async function onAccount(account) {
  const next = account ? String(account) : null
  if (next === userId) return
  userId = next
  if (!next) {
    // Signed out: the list belonged to the account this browser was matched with.
    if (read(USER_KEY, null) !== null) {
      keep([])
      pending = {}
      write(PENDING_KEY, pending)
      write(USER_KEY, null)
    }
    return
  }
  await syncSaved()
}

/** Follows the auth store: call once, when the app starts. */
export function followAccount(auth) {
  watch(
    () => (auth.isAuthenticated ? auth.user?.id || null : null),
    (id) => {
      // A signed-in session whose user is still loading is not a sign-out.
      if (auth.isAuthenticated && !id) return
      onAccount(id)
    },
    { immediate: true }
  )
}

/** For tests: start again from what is in localStorage. */
export function resetFavoritesForTest() {
  savedIds.value = read(KEY, []).map(String)
  pending = read(PENDING_KEY, {})
  userId = null
}
