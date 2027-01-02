/**
 * The company portal's sections: every console an account can reach, grouped by what the
 * organization does. One source for the portal sidebar, the chip row on phones, the overview
 * tiles and the account menu.
 *
 * Grouping follows the organization type (`orgType`), availability follows the account's roles:
 * a route the roles cannot open is never listed, whatever the type says.
 */

import { tr } from '@/i18n/autoText'
import { membershipReadOnly } from './pendingMembership'

/** Organization type to the portal "kind" that decides grouping and overview content. */
export function portalKind(orgType) {
  switch (orgType) {
    case 'REAL_ESTATE_COMPANY':
    case 'DEVELOPER':
      return 'developer'
    case 'SUPPLIER':
      return 'supplier'
    case 'CONTRACTOR':
    case 'FINISHING_CONTRACTOR':
    case 'CONSULTANT_ARCHITECT':
      return 'builder'
    case 'BANK':
      return 'bank'
    case 'INSURANCE':
      return 'insurance'
    case 'MEDIA_COMPANY':
      return 'media'
    default:
      return orgType ? 'other' : 'none'
  }
}

export function workspaceGroups(auth, t, orgType = null) {
  const org = Boolean(auth.user?.organizationId)
  const realtor = auth.hasRole('REALTOR')
  const supplier = auth.hasRole('SUPPLIER')
  const buyer = auth.hasRole('BUYER')
  const banker = auth.hasRole('BANKER')
  const seller = supplier || realtor
  const kind = portalKind(orgType)
  // Without a known type, fall back to what the roles imply.
  const developer = kind === 'developer' || (kind === 'none' && realtor)
  const builder = kind === 'builder'
  const supplyKind = kind === 'supplier' || (kind === 'none' && supplier && !realtor)
  const servicesLabel = builder || kind === 'insurance' || kind === 'media'

  const groups = [
    {
      key: 'properties',
      label: t('workspace.groups.properties'),
      show: realtor && !auth.isAdmin,
      items: [
        { key: 'propertiesHome', to: '/workspace/properties', icon: 'home_work', label: t('workspace.items.propertiesHomeLabel'), text: t('workspace.items.propertiesHome') },
        { key: 'submitProperty', write: true, to: '/workspace/properties/new', icon: 'add_home_work', label: t('nav.submitProperty'), text: t('workspace.items.submitProperty') },
        { key: 'buildings', to: '/workspace/buildings', icon: 'domain', label: t('nav.buildings'), text: t('workspace.items.buildings') },
        { key: 'purchaseOrdersReceived', to: '/workspace/properties/purchase-orders', icon: 'receipt_long', label: t('workspace.items.purchaseOrdersReceivedLabel'), text: t('workspace.items.purchaseOrdersReceived') }
      ]
    },
    {
      // What customers say to and about the company: every kind of company has these.
      key: 'customers',
      label: tr('Customers'),
      show: org && !auth.isAdmin,
      items: [
        { key: 'messages', to: '/workspace/messages', icon: 'chat', label: t('workspace.items.messagesLabel'), text: tr('Enquiries from your pages, and conversations with buyers') },
        { key: 'reviews', to: '/workspace/reviews', icon: 'star', label: tr('Reviews'), text: tr('What customers wrote about your company and your properties') }
      ]
    },
    {
      key: 'sell',
      label: servicesLabel ? t('workspace.groups.services') : t('workspace.groups.sell'),
      show: seller && !auth.isAdmin,
      items: [
        { key: 'listings', to: '/workspace/marketplace/listings', icon: 'sell', label: t('seller.nav.listings'), text: t('workspace.items.listings') },
        { key: 'quotes', to: '/workspace/marketplace/quotes', icon: 'request_quote', label: t('seller.nav.quotes'), text: t('workspace.items.quotes') },
        { key: 'orders', to: '/workspace/marketplace/orders', icon: 'local_mall', label: t('seller.nav.orders'), text: t('workspace.items.orders'), show: !servicesLabel },
        { key: 'payouts', to: '/workspace/marketplace/payouts', icon: 'payments', label: tr('Payouts'), text: tr('What Ethio Build Connect owes you and has paid you') }
      ]
    },
    {
      key: 'tenders',
      label: t('workspace.groups.tenders'),
      show: !auth.isAdmin && (realtor || (org && !banker)),
      items: [
        { key: 'myTenders', to: '/workspace/my-tenders', icon: 'gavel', label: t('nav.myTenders'), text: t('workspace.items.myTenders'), show: realtor },
        { key: 'bids', to: '/workspace/bids', icon: 'assignment_turned_in', label: t('nav.myBids'), text: t('workspace.items.bids'), show: org && !banker }
      ]
    },
    {
      key: 'construction',
      label: t('workspace.groups.construction'),
      show: !auth.isAdmin && (developer || builder),
      items: [
        { key: 'construction', to: '/workspace/construction', icon: 'construction', label: t('nav.construction'), text: t('workspace.items.construction'), show: realtor },
        { key: 'projects', to: '/workspace/construction/projects', icon: 'foundation', label: t('construction.projects'), text: t('workspace.items.projects') },
        { key: 'myTasks', to: '/workspace/construction/my-tasks', icon: 'task_alt', label: tr('My tasks'), text: tr('The tasks given to you in every project') },
        { key: 'materialOrders', to: '/workspace/construction/orders', icon: 'local_shipping', label: t('construction.materialOrders'), text: t('workspace.items.materialOrders'), show: realtor || supplier },
        { key: 'inventory', to: '/workspace/construction/inventory', icon: 'inventory_2', label: t('workspace.items.inventoryLabel'), text: t('workspace.items.inventory'), show: realtor || supplier }
      ]
    },
    {
      key: 'supply',
      label: t('workspace.groups.supply'),
      show: supplier && supplyKind && !auth.isAdmin,
      items: [
        { key: 'supplier', to: '/workspace/supply', icon: 'local_shipping', label: t('nav.supplier'), text: t('workspace.items.supplier') },
        { key: 'materialOrders', to: '/workspace/construction/orders', icon: 'move_to_inbox', label: t('construction.materialOrders'), text: t('workspace.items.materialOrders') },
        { key: 'inventory', to: '/workspace/construction/inventory', icon: 'inventory_2', label: t('workspace.items.inventoryLabel'), text: t('workspace.items.inventory') }
      ]
    },
    {
      key: 'banking',
      label: t('workspace.groups.banking'),
      show: banker && !auth.isAdmin,
      items: [
        { key: 'banking', to: '/workspace/banking', icon: 'account_balance', label: t('nav.banking'), text: t('workspace.items.banking') },
        { key: 'loanApplications', to: '/workspace/banking/loan-applications', icon: 'fact_check', label: t('workspace.items.loanApplicationsLabel'), text: t('workspace.items.loanApplications') }
      ]
    },
    {
      key: 'buy',
      label: t('workspace.groups.buy'),
      show: !auth.isAdmin,
      items: [
        { key: 'myOrders', to: '/workspace/marketplace/my-orders', icon: 'shopping_bag', label: t('nav.myOrders'), text: t('workspace.items.myOrders') },
        { key: 'myEnquiries', to: '/workspace/my-enquiries', icon: 'mark_email_read', label: tr('My enquiries'), text: tr('What you asked companies about') },
        { key: 'myQuotes', to: '/workspace/marketplace/my-quotes', icon: 'forum', label: t('quotes.myQuotes'), text: t('workspace.items.myQuotes') },
        { key: 'purchases', to: '/workspace/purchases', icon: 'receipt_long', label: t('nav.myPurchases'), text: t('workspace.items.purchases'), show: buyer },
        { key: 'loans', to: '/workspace/loans', icon: 'account_balance_wallet', label: t('nav.myLoans'), text: t('workspace.items.loans'), show: buyer }
      ]
    },
    {
      key: 'company',
      label: t('workspace.groups.company'),
      show: org && !auth.isAdmin,
      items: [
        { key: 'companyProfile', to: '/workspace/company', icon: 'badge', label: t('workspace.companyProfile'), text: t('workspace.items.companyProfile') },
        { key: 'members', to: '/workspace/company/members', icon: 'group', label: tr('Team members'), text: tr('Approve people who ask to join your company') },
        { key: 'profile', to: '/workspace/profile', icon: 'person', label: t('common.profile'), text: t('workspace.items.profile') }
      ]
    }
  ]
  return groups
    .filter((g) => g.show)
    // An account waiting for a company admin's approval is read-only: no entry that only creates.
    .map((g) => ({ ...g, items: g.items.filter((i) => i.show !== false && !(i.write && membershipReadOnly.value)) }))
    .filter((g) => g.items.length)
}
