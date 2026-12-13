import { inject, provide } from 'vue'

/**
 * Whether a view is being shown inside the admin portal or the workspace (in the portal pop-up or
 * one of the in-portal frames) rather than as a page of the public site.
 *
 * The detail views (a property, a building, an organization) serve both. Buttons that manage a
 * record (create a property credit, add a unit, manage sponsorships) belong to the portals only:
 * a signed-in admin or company user browsing the public site sees what a visitor sees.
 */
const KEY = Symbol('inPortal')

export function provideInPortal() {
  provide(KEY, true)
}

export function useInPortal() {
  return inject(KEY, false)
}
