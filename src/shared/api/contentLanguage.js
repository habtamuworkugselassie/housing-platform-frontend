/**
 * Asks the server for typed content (titles, descriptions, addresses) in the reader's language.
 *
 * People type their listings in English. The server keeps an Amharic translation beside it and
 * puts it into what a page reads when the request carries `X-Content-Language: am`.
 *
 * Only a public page asks, and only when it reads (GET). A page in the admin portal or the company
 * workspace never asks: its forms must show, and save back, the English that is stored.
 */
export const CONTENT_LANGUAGE_HEADER = 'X-Content-Language'

/** 'am' when a read made from this page should come back in Amharic; otherwise null. */
export function contentLanguageFor(pathname, method) {
  if (String(method || 'get').toLowerCase() !== 'get') return null
  const path = String(pathname || '')
  if (!/^\/am(\/|$)/.test(path)) return null
  const page = path.replace(/^\/am(?=\/|$)/, '') || '/'
  if (/^\/(admin|workspace)(\/|$)/.test(page)) return null
  return 'am'
}
