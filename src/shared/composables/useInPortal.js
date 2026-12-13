import { computed, inject, provide } from 'vue'

/**
 * Whether a view is being shown inside the admin portal or the workspace (in the portal pop-up or
 * one of the in-portal frames) rather than as a page of the public site, and in which of the two.
 *
 * The detail views (a property, a building, a listing, a tender, an organization) serve all three:
 *
 *  - On the public site a signed-in admin or company user sees what a visitor sees: buttons that
 *    manage a record (create a property credit, add a unit, manage sponsorships) need `useInPortal()`.
 *  - In the admin portal the admin is reading a record, not shopping: what a visitor does (enquire,
 *    request a quote, order, bid, contact, favourite, write a review) is hidden with `useAdminView()`.
 *  - In the workspace a company or a buyer does buy, so those stay.
 */
const KEY = Symbol('inPortal')
const KIND = Symbol('portalKind')

/** kind: 'admin' | 'workspace', or a function returning it (the pop-up serves both). */
export function provideInPortal(kind) {
  provide(KEY, true)
  provide(KIND, typeof kind === 'function' ? kind : () => kind)
}

export function useInPortal() {
  return inject(KEY, false)
}

/** True when the view is shown to an admin inside the admin portal. */
export function useAdminView() {
  const kind = inject(KIND, () => null)
  return computed(() => kind() === 'admin')
}
