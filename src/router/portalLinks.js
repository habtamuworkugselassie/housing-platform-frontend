/**
 * Tells which portal a page belongs to. Cards and links all over the app point at the public
 * pages (`/marketplace/properties/:id`, `/directory/<category>/<company>`, ...); followed from the admin portal or the
 * company workspace they open as a pop-up over the page instead (see portalDetail.js).
 */

const stripLocale = (path) => path.replace(/^\/am(?=\/|$)/, '') || '/'

/** Which portal a page belongs to: 'admin', 'workspace', or null for the public site. */
export function portalOf(route) {
  if (!route || !route.matched?.length) return null
  const path = stripLocale(route.path)
  if (path === '/admin' || path.startsWith('/admin/')) return 'admin'
  return route.meta?.requiresAuth && route.meta?.hideLayout ? 'workspace' : null
}
