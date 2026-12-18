/**
 * Where "Dashboard" takes an account. Every signed-in page lives in one of the two portals, never
 * on the public site: an admin's home is the admin portal, and everyone else's is the workspace
 * (the company's portal, a buyer's orders and purchases, or, for an account that sells but has no
 * company yet, the workspace's invitation to register one).
 */
export function accountHome(auth) {
  if (auth.isAdmin) return '/admin'
  // A finance admin is in the admin portal for the books only.
  return auth.hasRole?.('FINANCE_ADMIN') ? '/admin/ledger' : '/workspace'
}

/** An account's own profile page, inside the portal it works in. */
export function accountProfile(auth) {
  return auth.isAdmin || auth.hasRole?.('FINANCE_ADMIN') ? '/admin/profile' : '/workspace/profile'
}

/** The ledger and the money screens: the owner and finance, not every admin. */
export function canSeeFinance(auth) {
  return !!auth.hasRole && (auth.hasRole('SUPER_ADMIN') || auth.hasRole('FINANCE_ADMIN'))
}
