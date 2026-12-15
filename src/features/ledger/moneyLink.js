import { canSeeFinance } from '@/features/workspace/accountHome'
import { tr } from '@/i18n/autoText'

/**
 * The "Money" action on a record in the admin portal: everything the ledger holds about that
 * property, listing or tender. Only for the owner and finance; null for anyone else.
 */
export function moneyAction(auth, portal, linkType, id) {
  if (portal !== 'admin' || !id || !canSeeFinance(auth)) return null
  return { key: 'money', to: { path: '/admin/ledger', query: { linkType, linkId: id } }, label: tr('Money') }
}
