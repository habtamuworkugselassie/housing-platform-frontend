import { reactive } from 'vue'

/**
 * The app's own "are you sure?", "give a reason" and "done" pop-ups, in place of the browser's
 * confirm(), prompt() and alert() boxes. They are the same closeable pop-up as everything else,
 * open above whatever pop-up asked, and are awaited like the calls they replace:
 *
 *   if (!(await confirmDialog(message))) return
 *   const reason = await promptDialog(message)   // null when closed without an answer
 *   notify(message)
 *
 * AppDialogs.vue (mounted once in App.vue) renders whatever is open.
 */
export const dialogs = reactive({ open: [] })
let next = 1

function ask(kind, message, value) {
  return new Promise((resolve) => {
    dialogs.open.push({ id: next++, kind, message: String(message ?? ''), value: value ?? '', resolve })
  })
}

/** Resolves true when confirmed, false when cancelled or closed. */
export const confirmDialog = (message) => ask('confirm', message)

/** Resolves the text entered, or null when cancelled or closed (as window.prompt does). */
export const promptDialog = (message, initial = '') => ask('prompt', message, initial)

/** A message to acknowledge. Resolves when it is closed; no need to await it. */
export const notify = (message) => ask('notice', message)

/** Used by AppDialogs.vue (and by tests, to answer what is open). */
export function answerDialog(id, result) {
  const i = dialogs.open.findIndex((d) => d.id === id)
  if (i < 0) return
  const [d] = dialogs.open.splice(i, 1)
  d.resolve(result)
}
