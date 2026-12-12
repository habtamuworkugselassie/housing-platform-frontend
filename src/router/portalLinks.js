/**
 * Keeps a signed-in person inside the portal they are working in.
 *
 * Cards and links all over the app point at the public pages (`/properties/:id`,
 * `/organizations/:id`, ...). Followed from the admin portal or the company workspace, that
 * dropped the person onto the public site, out of the portal's menu. This maps such a link to
 * the same page shown inside the portal the person came from.
 *
 * A link opened directly (typed, bookmarked, new tab) has no "from" page and stays public.
 */

/** Public route name -> the path segment and param of its in-portal twin. */
const TWINS = {
  PropertyDetails: ['properties', 'id'],
  BuildingDetails: ['buildings', 'id'],
  MarketListing: ['listings', 'slug'],
  TenderDetail: ['tenders', 'reference'],
  OrganizationDetail: ['organizations', 'id']
}

const stripLocale = (path) => path.replace(/^\/am(?=\/|$)/, '') || '/'

/** Which portal a page belongs to: 'admin', 'workspace', or null for the public site. */
export function portalOf(route) {
  if (!route || !route.matched?.length) return null
  const path = stripLocale(route.path)
  if (path === '/admin' || path.startsWith('/admin/')) return 'admin'
  return route.meta?.requiresAuth && route.meta?.hideLayout ? 'workspace' : null
}

/**
 * The in-portal path for a navigation that would leave the portal, or null to let it through.
 */
export function portalPathFor(to, from, auth) {
  if (!auth?.isAuthenticated) return null
  const twin = TWINS[to.meta?.baseName || to.name]
  if (!twin) return null
  const portal = portalOf(from)
  if (!portal) return null
  if (portal === 'admin' && !auth.isAdmin) return null
  const [segment, param] = twin
  const value = to.params?.[param]
  if (!value) return null
  const base = portal === 'admin' ? '/admin/view' : '/workspace'
  return `${base}/${segment}/${encodeURIComponent(String(value))}`
}
