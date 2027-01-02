/**
 * Time on the website: the reader's own device time (the owner, 2026-12-22).
 *
 * The server keeps every moment in UTC and sends it marked as such (`2026-12-22T16:47:38Z`), so
 * `new Date(value)` and `toLocaleString()` show it on the reader's clock with nothing more to do.
 * What needs care is the other direction and the places that cut the text instead of reading it:
 *
 * - a `datetime-local` box holds the reader's clock time with no zone: fill it with `toInput()`
 *   and send what was typed with `fromInput()`, never the text as it is;
 * - "today" is the reader's day, `today()`, not `new Date().toISOString().slice(0, 10)`, which is
 *   the day in UTC and is yesterday until 03:00 in Addis Ababa;
 * - a moment the server sent with no zone (an older server) is UTC: `moment()` reads it so;
 * - a calendar day (`2026-12-22`, a due date) is that day wherever the reader is: `day()` reads it,
 *   since `new Date('2026-12-22')` is midnight UTC and shows the day before west of UTC.
 */

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const NO_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/

const two = (n) => String(n).padStart(2, '0')

/** A moment from the server as a Date, or null. One with no zone is UTC. */
export function moment(value) {
  if (value == null || value === '') return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  const text = String(value)
  const date = new Date(NO_ZONE.test(text) ? `${text}Z` : text)
  return Number.isNaN(date.getTime()) ? null : date
}

/** A moment as a `datetime-local` box shows it: the reader's clock, `2026-12-22T19:47`. */
export function toInput(value) {
  const d = moment(value)
  if (!d) return ''
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`
}

/** What was typed in a `datetime-local` box as the moment to send: `2026-12-22T16:47:00.000Z`. */
export function fromInput(value) {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

/** The reader's day, `2026-12-22`, for a date box. */
export function today(now = new Date()) {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

/** A calendar day from the server as a Date at the reader's midnight of that day; anything else as `moment()`. */
export function day(value) {
  if (typeof value !== 'string' || !DATE_ONLY.test(value)) return moment(value)
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}
