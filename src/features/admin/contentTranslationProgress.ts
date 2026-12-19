import { reactive } from 'vue'
import { translationsApi } from './translations.api'

/**
 * How far the machine is with the typed content, kept up to date while it works. One place asks
 * the server, so the settings card and the list under it show the same counts and refresh
 * together without anyone pressing a button.
 */
export const contentProgress = reactive({ waiting: null as number | null, translated: 0, failed: 0 })

const EVERY_MS = 5000
let timer: ReturnType<typeof setInterval> | null = null
let until = 0

async function refresh() {
  try {
    const p = await translationsApi.contentProgress()
    if (!p) return
    contentProgress.waiting = Number(p.waiting ?? 0)
    contentProgress.translated = Number(p.translated ?? 0)
    contentProgress.failed = Number(p.failed ?? 0)
  } catch {
    // A missed count is asked for again on the next turn.
  }
}

async function tick() {
  await refresh()
  if (!contentProgress.waiting && Date.now() > until) stopContentProgress()
}

/**
 * Reads the counts now and keeps reading them while something waits. `atLeastMs` keeps it going
 * for a while even at zero: after a run or a switch the server fills the queue a moment later.
 */
export function watchContentProgress(atLeastMs = 0) {
  until = Math.max(until, Date.now() + atLeastMs)
  void refresh()
  if (!timer) timer = setInterval(tick, EVERY_MS)
}

export function stopContentProgress() {
  if (timer) clearInterval(timer)
  timer = null
  until = 0
}
