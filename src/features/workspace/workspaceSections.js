/**
 * The signed-in workspace: every console a user can reach, grouped by what they do there.
 * One source for the Workspace page, the chip nav on console pages and the account menu.
 */
export function workspaceGroups(auth, t) {
  const org = Boolean(auth.user?.organizationId)
  const realtor = auth.hasRole('REALTOR')
  const supplier = auth.hasRole('SUPPLIER')
  const buyer = auth.hasRole('BUYER')
  const banker = auth.hasRole('BANKER')
  const seller = supplier || realtor
  const groups = [
    {
      key: 'sell',
      label: t('workspace.groups.sell'),
      show: seller,
      items: [
        { key: 'listings', to: '/seller/listings', icon: 'sell', label: t('seller.nav.listings'), text: t('workspace.items.listings') },
        { key: 'quotes', to: '/seller/quotes', icon: 'request_quote', label: t('seller.nav.quotes'), text: t('workspace.items.quotes') },
        { key: 'orders', to: '/seller/orders', icon: 'local_mall', label: t('seller.nav.orders'), text: t('workspace.items.orders') }
      ]
    },
    {
      key: 'tenders',
      label: t('workspace.groups.tenders'),
      show: !auth.isAdmin && (realtor || (org && !banker)),
      items: [
        { key: 'myTenders', to: '/developer/tenders', icon: 'gavel', label: t('nav.myTenders'), text: t('workspace.items.myTenders'), show: realtor },
        { key: 'bids', to: '/bids', icon: 'assignment_turned_in', label: t('nav.myBids'), text: t('workspace.items.bids'), show: org && !banker && !auth.isAdmin }
      ]
    },
    {
      key: 'buy',
      label: t('workspace.groups.buy'),
      show: !auth.isAdmin,
      items: [
        { key: 'myOrders', to: '/my/orders', icon: 'shopping_bag', label: t('nav.myOrders'), text: t('workspace.items.myOrders') },
        { key: 'myQuotes', to: '/my/quotes', icon: 'forum', label: t('quotes.myQuotes'), text: t('workspace.items.myQuotes') },
        { key: 'purchases', to: '/purchase-orders', icon: 'receipt_long', label: t('nav.myPurchases'), text: t('workspace.items.purchases'), show: buyer },
        { key: 'loans', to: '/loan-applications', icon: 'account_balance_wallet', label: t('nav.myLoans'), text: t('workspace.items.loans'), show: buyer }
      ]
    },
    {
      key: 'company',
      label: t('workspace.groups.company'),
      show: realtor || supplier || banker || auth.isExhibitor,
      items: [
        { key: 'buildings', to: '/buildings', icon: 'domain', label: t('nav.buildings'), text: t('workspace.items.buildings'), show: realtor },
        { key: 'submitProperty', to: '/submit-property', icon: 'add_home_work', label: t('nav.submitProperty'), text: t('workspace.items.submitProperty'), show: realtor },
        { key: 'messages', to: '/agent/messages', icon: 'chat', label: t('workspace.items.messagesLabel'), text: t('workspace.items.messages'), show: realtor },
        { key: 'construction', to: '/construction/dashboard', icon: 'construction', label: t('nav.construction'), text: t('workspace.items.construction'), show: realtor },
        { key: 'supplier', to: '/supplier/dashboard', icon: 'local_shipping', label: t('nav.supplier'), text: t('workspace.items.supplier'), show: supplier },
        { key: 'banking', to: '/banking/dashboard', icon: 'account_balance', label: t('nav.banking'), text: t('workspace.items.banking'), show: banker },
        { key: 'exhibitor', to: '/exhibitor', icon: 'storefront', label: t('nav.exhibitorPortal'), text: t('workspace.items.exhibitor'), show: auth.isExhibitor }
      ]
    }
  ]
  return groups
    .filter((g) => g.show)
    .map((g) => ({ ...g, items: g.items.filter((i) => i.show !== false) }))
    .filter((g) => g.items.length)
}
