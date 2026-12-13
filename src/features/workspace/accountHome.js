/**
 * Where "Dashboard" takes an account. Every signed-in page lives in one of the two portals, never
 * on the public site: an admin's home is the admin portal, and everyone else's is the workspace
 * (the company's portal, a buyer's orders and purchases, or, for an account that sells but has no
 * company yet, the workspace's invitation to register one).
 */
export function accountHome(auth) {
  return auth.isAdmin ? '/admin' : '/workspace'
}
