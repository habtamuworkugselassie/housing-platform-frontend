/**
 * Where "Dashboard" takes an account. A company account and a plain buyer both have a
 * workspace: the company's portal, or the buyer's orders, quotes and purchases. Admins, and
 * accounts that are setting up a company (a seller or bank role with no company yet), keep the
 * older dashboard, which carries those set-up steps.
 */
export function accountHome(auth) {
  if (auth.isAdmin) return '/dashboard'
  if (auth.user?.organizationId) return '/workspace'
  const sells = auth.hasRole('REALTOR') || auth.hasRole('SUPPLIER') || auth.hasRole('BANKER')
  return sells ? '/dashboard' : '/workspace'
}
