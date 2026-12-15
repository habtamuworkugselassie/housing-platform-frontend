/**
 * Which other websites a property's 360° tour may come from, and how each is shown.
 *
 * The same list the backend checks (PUT /properties/{id}/tour). A link to anything else is never
 * put in an iframe, so a tour cannot be used to show an arbitrary page inside ours.
 */
export const TOUR_HOSTS = [
  'kuula.co',
  'my.matterport.com',
  'matterport.com',
  'momento360.com',
  'cloudpano.com',
  'app.cloudpano.com',
  'www.theasys.io',
  'theasys.io',
  'panoee.com',
  'tourmkr.com',
  'www.youtube.com',
  'youtube.com',
  'youtu.be'
]

/** The parsed link, or null when it is not an https link to one of the hosts above (or a subdomain). */
function parse(raw) {
  let url
  try {
    url = new URL(String(raw || '').trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null
  const host = url.hostname.toLowerCase()
  return TOUR_HOSTS.some((h) => host === h || host.endsWith(`.${h}`)) ? url : null
}

export function isAllowedTourUrl(raw) {
  return parse(raw) !== null
}

/**
 * The address to put in the iframe. YouTube's watch and short links refuse to be framed, so they
 * become the embed address of the same video; every other host is framed as given.
 */
export function tourEmbedUrl(raw) {
  const url = parse(raw)
  if (!url) return null
  const host = url.hostname.toLowerCase()
  let videoId = null
  if (host === 'youtu.be') videoId = url.pathname.slice(1).split('/')[0]
  else if (/(^|\.)youtube\.com$/.test(host)) {
    if (url.pathname === '/watch') videoId = url.searchParams.get('v')
    else if (url.pathname.startsWith('/embed/')) return url.toString()
    else if (url.pathname.startsWith('/shorts/') || url.pathname.startsWith('/live/')) videoId = url.pathname.split('/')[2]
  }
  if (videoId !== null) return /^[\w-]{6,20}$/.test(videoId) ? `https://www.youtube.com/embed/${videoId}` : null
  return url.toString()
}

/** True when the tour has anything to show. */
export function tourHasContent(tour) {
  return !!tour && ((Array.isArray(tour.scenes) && tour.scenes.length > 0) || isAllowedTourUrl(tour.externalUrl))
}
