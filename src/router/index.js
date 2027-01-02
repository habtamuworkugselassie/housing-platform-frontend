import { watch } from 'vue'
import { accountHome, accountProfile, canSeeFinance } from '@/features/workspace/accountHome'
import { mustChangePassword } from '@/features/auth/passwordChange'
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/features/auth'
import { closePortalDetail, detailFor, openPortalDetail } from './portalDetail'
import { useLocaleStore } from '@/stores/locale'
import { trackPageView } from '@/utils/analytics'
import {
  ensureMetaTag,
  ensureLinkTag,
  canonicalUrlForRoute,
  applyIndexableRobots,
  applyNoindexRobots,
  getPublicSiteUrl,
  removeBreadcrumbJsonLd,
  applyHreflangAlternates
} from '@/utils/seo'
import { fillExpo } from '@/shared/expoDates'
import { defaultSeo, amDefaultSeo, seoByRouteName, amSeoByRouteName } from './routeSeo'
import { followHeading, stopFollowingHeading } from './pageTitle'
import { CATEGORY_PATTERN, PROPERTIES_PATH, propertyPath, buildingPath } from '@/shared/publicPaths'
import {
  DEFAULT_URL_LOCALE,
  URL_LOCALES,
  localeFromPath,
  localePrefix,
  pathForLocale
} from '@/i18n/localeRoutes'

/** The admin portal's address for a workspace one (an admin has no workspace). */
const ADMIN_TWINS = [
  [/^\/workspace\/profile$/, '/admin/profile'],
  [/^\/workspace\/(?:purchases|properties\/purchase-orders)\/([^/]+)$/, '/admin/purchase-orders/$1'],
  [/^\/workspace\/(?:purchases|properties\/purchase-orders)$/, '/admin/purchase-orders'],
  [/^\/workspace\/loans\/([^/]+)$/, '/admin/loans/$1'],
  [/^\/workspace\/(?:loans|banking\/loan-applications)$/, '/admin/loans'],
  [/^\/workspace\/marketplace\/(?:my-)?orders\/([^/]+)$/, '/admin/marketplace/orders/$1'],
  [/^\/workspace\/marketplace\/listings\/([^/]+)$/, '/admin/marketplace/listings/$1'],
  [/^\/workspace\/marketplace(\/.*)?$/, '/admin/marketplace'],
  [/^\/workspace\/buildings$/, '/admin/buildings'],
  [/^\/workspace\/properties$/, '/admin/properties'],
  [/^\/workspace\/construction(\/.*)?$/, '/admin/construction']
]
export function adminTwin(path) {
  const p = path.replace(/^\/am(?=\/)/, '')
  for (const [re, to] of ADMIN_TWINS) if (re.test(p)) return p.replace(re, to)
  return '/admin'
}

/** An address that moved: same language, same query. */
function moved(to, path) {
  const am = to.meta?.locale === 'am'
  return { path: am ? (path === '/' ? '/am' : `/am${path}`) : path, query: to.query, hash: to.hash }
}

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/features/exhibition/views/ExhibitionLandingView.vue')
  },
  // Properties and buildings are on the marketplace (src/shared/publicPaths.js). The real-estate
  // addresses they had before redirect there; nginx answers them with a 301 for a full load.
  {
    path: '/marketplace/properties',
    name: 'Properties',
    component: () => import('@/features/property/views/HomeView.vue')
  },
  {
    // Saved properties live in the browser (no account), so this is personal: never indexed.
    path: '/saved',
    name: 'SavedProperties',
    component: () => import('@/features/property/views/SavedPropertiesView.vue'),
    meta: { noindex: true }
  },
  {
    // Compare picked properties; the ids ride in the query. Personal, so never indexed.
    path: '/marketplace/properties/compare',
    name: 'PropertyCompare',
    component: () => import('@/features/property/views/PropertyCompareView.vue'),
    meta: { noindex: true }
  },
  {
    path: '/marketplace/properties/:id',
    name: 'PropertyDetails',
    component: () => import('@/features/property/views/PropertyDetailsView.vue')
  },
  {
    path: '/marketplace/buildings/:id',
    name: 'BuildingDetails',
    component: () => import('@/features/property/views/BuildingDetailsView.vue')
  },
  {
    // The property's 360° tour alone, full screen (shared links, the mobile app's in-app browser).
    path: '/marketplace/properties/:id/tour',
    name: 'PropertyTour',
    component: () => import('@/features/property/views/PropertyTourView.vue'),
    meta: { noindex: true, hideLayout: true }
  },
  {
    // A building's 360° tour alone, full screen: the same page as a property's.
    path: '/marketplace/buildings/:id/tour',
    name: 'BuildingTour',
    component: () => import('@/features/property/views/PropertyTourView.vue'),
    meta: { noindex: true, hideLayout: true, tourOf: 'buildings' }
  },
  { path: '/real-estate', redirect: (to) => moved(to, PROPERTIES_PATH) },
  { path: '/marketplace/real-estate', redirect: (to) => moved(to, PROPERTIES_PATH) },
  { path: '/properties', redirect: (to) => moved(to, PROPERTIES_PATH) },
  { path: '/properties/:id', redirect: (to) => moved(to, propertyPath(to.params.id)) },
  { path: '/properties/:id/purchase', redirect: (to) => moved(to, `${propertyPath(to.params.id)}/purchase`) },
  { path: '/properties/:id/tour', redirect: (to) => moved(to, `${propertyPath(to.params.id)}/tour`) },
  { path: '/buildings/:id', redirect: (to) => moved(to, buildingPath(to.params.id)) },
  { path: '/buildings/:id/tour', redirect: (to) => moved(to, `${buildingPath(to.params.id)}/tour`) },
  {
    path: '/workspace',
    name: 'Workspace',
    component: () => import('@/features/workspace/views/WorkspaceView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/directory',
    name: 'Directory',
    component: () => import('@/features/directory/views/DirectoryView.vue')
  },
  {
    path: '/directory/:category(developers|banks|insurance|contractors|consultants-and-architects|suppliers|finishing-work|media)',
    name: 'DirectoryCategory',
    component: () => import('@/features/marketplace/views/MarketplaceOrganizationsView.vue')
  },
  // The organization pages used to live under /marketplace; keep those links working.
  {
    path: '/marketplace/:category(banks|insurance|contractors|consultants-and-architects|suppliers|finishing-work)',
    redirect: (to) => ({ path: `${to.meta?.locale === 'am' ? '/am' : ''}/directory/${to.params.category}` })
  },
  {
    path: '/marketplace',
    name: 'MarketHub',
    component: () => import('@/features/market/views/MarketHubView.vue')
  },
  {
    path: '/marketplace/products',
    name: 'MarketProducts',
    component: () => import('@/features/market/views/MarketBrowseView.vue'),
    props: { kind: 'PRODUCT' }
  },
  {
    path: '/marketplace/services',
    name: 'MarketServices',
    component: () => import('@/features/market/views/MarketBrowseView.vue'),
    props: { kind: 'SERVICE' }
  },
  {
    path: '/marketplace/listings/:slug',
    name: 'MarketListing',
    component: () => import('@/features/market/views/MarketListingDetailView.vue')
  },
  {
    path: '/marketplace/compare',
    name: 'MarketCompare',
    component: () => import('@/features/market/views/MarketCompareView.vue'),
    meta: { noindex: true }
  },
  {
    path: '/workspace/marketplace/listings',
    name: 'SellerListings',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, formHost: 'sellerListings' }
  },
  {
    path: '/workspace/marketplace/listings/:id',
    name: 'SellerListingForm',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, formHost: 'sellerListings', formOpen: true }
  },
  {
    path: '/workspace/marketplace/quotes',
    name: 'SellerQuotes',
    component: () => import('@/features/market/views/SellerQuotesView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/marketplace/orders',
    name: 'SellerOrders',
    component: () => import('@/features/market/views/SellerOrdersView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    // A company's own money with the platform: what it is owed and has been paid.
    path: '/workspace/marketplace/payouts',
    name: 'SellerPayouts',
    component: () => import('@/features/ledger/SellerPayoutsView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/marketplace/orders/:id',
    name: 'SellerOrderDetail',
    component: () => import('@/features/market/views/ProductOrderDetailView.vue'),
    props: { seller: true },
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/marketplace/orders/new',
    name: 'ProductOrderCreate',
    component: () => import('@/features/market/views/ProductOrderCreateView.vue'),
    // Public on purpose: a visitor creates an account or signs in on the page itself.
    meta: { noindex: true }
  },
  {
    path: '/workspace/marketplace/my-orders',
    name: 'MyProductOrders',
    component: () => import('@/features/market/views/MyOrdersView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/marketplace/my-orders/:id',
    name: 'MyProductOrder',
    component: () => import('@/features/market/views/ProductOrderDetailView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/marketplace/my-quotes/:id?',
    name: 'MyQuotes',
    component: () => import('@/features/market/views/MyQuotesView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/marketplace/tenders',
    name: 'TenderBoard',
    component: () => import('@/features/market/views/TenderBoardView.vue')
  },
  {
    path: '/marketplace/tenders/:reference',
    name: 'TenderDetail',
    component: () => import('@/features/market/views/TenderDetailView.vue')
  },
  {
    path: '/workspace/my-tenders',
    name: 'DeveloperTenders',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, formHost: 'developerTenders' }
  },
  {
    path: '/workspace/my-tenders/new',
    name: 'DeveloperTenderNew',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, formHost: 'developerTenders', formOpen: true }
  },
  {
    path: '/workspace/my-tenders/:id/edit',
    name: 'DeveloperTenderEdit',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, formHost: 'developerTenders', formOpen: true }
  },
  {
    path: '/workspace/my-tenders/:id',
    name: 'DeveloperTenderDetail',
    component: () => import('@/features/market/views/DeveloperTenderDetailView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/bids',
    name: 'BidderConsole',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, formHost: 'bids' }
  },
  {
    path: '/workspace/bids/:tenderId',
    name: 'BidForm',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, formHost: 'bids', formOpen: true }
  },
  {
    path: '/admin/marketplace/listings/:id',
    name: 'AdminMarketListingForm',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, adminListing: true, hideLayout: true, formHost: 'adminMarket', formOpen: true }
  },
  {
    path: '/admin/marketplace/orders/:id',
    name: 'AdminMarketOrder',
    component: () => import('@/features/market/views/ProductOrderDetailView.vue'),
    props: { admin: true },
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    // A company's page: /directory/<category>/<the name in its address>.
    path: `/directory/:category(${CATEGORY_PATTERN})/:slug`,
    name: 'OrganizationDetail',
    component: () => import('@/features/marketplace/views/OrganizationDetailView.vue')
  },
  {
    // Its old address. The page loads the company by id and replaces the address with the one
    // above; links that only know a company's id still land here.
    path: '/organizations/:id',
    name: 'OrganizationById',
    component: () => import('@/features/marketplace/views/OrganizationDetailView.vue'),
    meta: { noindex: true }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/features/auth/views/RegisterView.vue'),
    meta: { noindex: true }
  },
  {
    path: '/register-visitor',
    name: 'RegisterVisitor',
    component: () => import('@/features/visitor/views/VisitorRegisterView.vue'),
    meta: { hideLayout: true }
  },
  {
    path: '/reserve/:reference',
    name: 'ReservationStatus',
    component: () => import('@/features/reservation/views/ReservationStatusView.vue'),
    meta: { noindex: true, hideLayout: true }
  },
  // Retired pages (2026-12-17, docs/BOUNDARIES.md): each moves permanently to the page that
  // replaces it, so printed QR codes and old links keep working. nginx answers them with a 301.
  // Portal pages that moved under their portal (2026-12-17): a company's and a buyer's marketplace
  // pages are in the workspace, the admin's marketplace screens in the admin portal. Links in
  // emails and notifications sent before keep working.
  ...[
    ['/seller/listings', '/workspace/marketplace/listings'],
    ['/seller/quotes', '/workspace/marketplace/quotes'],
    ['/seller/orders', '/workspace/marketplace/orders'],
    ['/seller/payouts', '/workspace/marketplace/payouts'],
    ['/my/orders', '/workspace/marketplace/my-orders'],
    ['/my/quotes', '/workspace/marketplace/my-quotes'],
    ['/admin/market', '/admin/marketplace'],
    ['/submit-property', '/workspace/properties/new'],
    ['/create-agent', '/workspace/agents/new'],
    ['/agent/messages', '/workspace/messages'],
    ['/seller/purchase-orders', '/workspace/properties/purchase-orders'],
    ['/developer/tenders', '/workspace/my-tenders'],
    ['/bids', '/workspace/bids'],
    ['/construction/dashboard', '/workspace/construction'],
    ['/construction', '/workspace/construction'],
    ['/supplier/dashboard', '/workspace/supply'],
    ['/banking/dashboard', '/workspace/banking'],
    ['/banking', '/workspace/banking'],
    ['/purchase-orders', '/workspace/purchases'],
    ['/loan-applications', '/workspace/loans'],
    ['/exhibitor', '/workspace/company'],
    ['/profile', '/workspace/profile'],
    ['/register-agent', '/workspace/register-agent']
  ].flatMap(([from, to]) => [
    { path: from, redirect: (r) => ({ path: to, query: r.query, hash: r.hash }) },
    { path: `${from}/:rest(.*)`, redirect: (r) => ({ path: `${to}/${r.params.rest}`, query: r.query, hash: r.hash }) }
  ]),
  { path: '/exhibitors', redirect: (to) => moved(to, '/directory') },
  { path: '/register-interest', redirect: (to) => ({ ...moved(to, '/'), hash: '#register' }) },
  { path: '/exhibition', redirect: (to) => ({ ...moved(to, '/'), hash: to.hash }) },
  {
    path: '/reserve',
    name: 'ReservePackage',
    component: () => import('@/features/reservation/views/ReservePackageView.vue'),
    meta: { hideLayout: true }
  },
  {
    // Short link for flyers and banners: /visit -> visitor registration, tagged as print.
    path: '/visit',
    name: 'VisitShortLink',
    redirect: (to) => ({ path: `${to.meta?.locale === 'am' ? '/am' : ''}/register-visitor`, query: { src: 'print' } }),
    meta: { noindex: true }
  },
  {
    path: '/badge/:code',
    name: 'VisitorBadge',
    component: () => import('@/features/visitor/views/VisitorBadgeView.vue'),
    meta: { noindex: true, hideLayout: true }
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/features/auth/views/LoginView.vue'),
    meta: { noindex: true }
  },
  {
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: () => import('@/features/auth/views/ForgotPasswordView.vue'),
    meta: { noindex: true }
  },
  {
    path: '/reset-password',
    name: 'ResetPassword',
    component: () => import('@/features/auth/views/ResetPasswordView.vue'),
    meta: { noindex: true }
  },
  {
    // Registering a company: in the workspace, once the person has an account. A visitor starts
    // at /register (an account for the company), which brings them here.
    path: '/workspace/register-company',
    name: 'RegisterCompany',
    component: () => import('@/features/identity/views/RegisterCompanyView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    // Its old address, linked from emails and the app: a visitor creates the account first.
    path: '/register-company',
    redirect: (to) => (useAuthStore().isAuthenticated ? { path: '/workspace/register-company', query: to.query } : { path: '/register', query: to.query })
  },
  {
    // After a Google/Apple sign-in opened a new buyer account, the person picks their workspace role.
    path: '/workspace/onboarding',
    name: 'Onboarding',
    component: () => import('@/features/auth/views/OnboardingRoleView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/register-agent',
    name: 'RegisterAgent',
    component: () => import('@/features/identity/views/RegisterAgentView.vue'),
    meta: { requiresAuth: true, requiresRealtor: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/agents/new',
    name: 'CreateAgent',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, requiresRealtor: true, noindex: true, hideLayout: true, formHost: 'agents', formOpen: true }
  },
  {
    path: '/workspace/properties/new',
    name: 'SubmitProperty',
    component: () => import('@/features/property/views/SubmitPropertyView.vue'),
    meta: { requiresAuth: true, requiresRealtor: true, noindex: true, hideLayout: true }
  },
  // The seller's side of property purchase orders lives under /seller, next to the seller's
  // marketplace orders and quotes. A seller is any company that sells here: a real-estate
  // company, a supplier, a contractor, an architect. Only companies that list properties
  // receive property purchase orders, so any other seller is taken to the orders it does
  // receive (products and services) instead of being turned away.
  {
    path: '/workspace/properties/purchase-orders',
    name: 'SellerPurchaseOrders',
    component: () => import('@/features/purchase/views/SellerPurchaseOrdersView.vue'),
    meta: { requiresAuth: true, requiresRealtor: true, realtorElse: '/workspace/marketplace/orders', noindex: true, hideLayout: true }
  },
  {
    // The same order page as the buyer's, at the seller's own address so its menu and
    // "back" stay with the orders it received.
    path: '/workspace/properties/purchase-orders/:id',
    name: 'SellerPurchaseOrderDetails',
    component: () => import('@/features/purchase/views/PurchaseOrderDetailsView.vue'),
    // No role gate: the API decides who may read an order, and the page shows the seller's
    // side to the company the order belongs to.
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  // Where these pages used to be; old bookmarks and links keep working.
  { path: '/dashboard/purchase-orders', redirect: '/workspace/properties/purchase-orders' },
  { path: '/dashboard/purchase-orders/:id', redirect: (to) => ({ path: `/workspace/properties/purchase-orders/${to.params.id}` }) },
  {
    path: '/workspace/messages',
    name: 'AgentMessages',
    component: () => import('@/features/property/views/AgentMessagesView.vue'),
    // Every company receives enquiries here; the conversations tab is for real-estate accounts.
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/reviews',
    name: 'ReceivedReviews',
    component: () => import('@/features/workspace/views/ReceivedReviewsView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/my-enquiries',
    name: 'MyEnquiries',
    component: () => import('@/features/enquiry/views/MyEnquiriesView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/properties/:id',
    name: 'PortalProperty',
    component: () => import('@/features/workspace/views/PortalFrameView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, frame: 'property' }
  },
  {
    path: '/workspace/buildings/:id',
    name: 'PortalBuilding',
    component: () => import('@/features/workspace/views/PortalFrameView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, frame: 'building' }
  },
  {
    path: '/workspace/listings/:slug',
    name: 'PortalListing',
    component: () => import('@/features/workspace/views/PortalFrameView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, frame: 'listing' }
  },
  {
    path: '/workspace/tenders/:reference',
    name: 'PortalTender',
    component: () => import('@/features/workspace/views/PortalFrameView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, frame: 'tender' }
  },
  {
    path: '/workspace/organizations/:id',
    name: 'PortalOrganization',
    component: () => import('@/features/workspace/views/PortalFrameView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true, frame: 'organization' }
  },
  {
    path: '/admin/view/properties/:id',
    name: 'AdminPropertyView',
    component: () => import('@/features/admin/views/AdminFrameView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true, frame: 'property' }
  },
  {
    path: '/admin/view/buildings/:id',
    name: 'AdminBuildingView',
    component: () => import('@/features/admin/views/AdminFrameView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true, frame: 'building' }
  },
  {
    path: '/admin/view/listings/:slug',
    name: 'AdminListingView',
    component: () => import('@/features/admin/views/AdminFrameView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true, frame: 'listing' }
  },
  {
    path: '/admin/view/tenders/:reference',
    name: 'AdminTenderView',
    component: () => import('@/features/admin/views/AdminFrameView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true, frame: 'tender' }
  },
  {
    path: '/admin/view/organizations/:id',
    name: 'AdminOrganizationView',
    component: () => import('@/features/admin/views/AdminFrameView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true, frame: 'organization' }
  },
  {
    path: '/workspace/properties',
    name: 'PropertiesHome',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, requiresRealtor: true, noindex: true, hideLayout: true, formHost: 'agents' }
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    // There is no dashboard page: the address leads to the account's portal (the admin portal for an
    // admin, the workspace for everyone else).
    redirect: () => accountHome(useAuthStore())
  },
  {
    path: '/workspace/company',
    name: 'ExhibitorPortal',
    component: () => import('@/features/exhibitor/views/ExhibitorPortalView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/company/members',
    name: 'CompanyMembers',
    component: () => import('@/features/workspace/views/CompanyMembersView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/profile',
    name: 'UserProfile',
    component: () => import('@/features/identity/views/UserProfileView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/sponsorships',
    name: 'Sponsorships',
    redirect: '/admin/sponsorships',
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/live',
    name: 'Live',
    component: () => import('@/features/exhibition/views/LiveView.vue')
  },
  {
    path: '/go-live',
    name: 'GoLive',
    component: () => import('@/features/exhibition/views/GoLiveView.vue'),
    meta: { noindex: true }
  },
  // Admin Portal Routes
  {
    path: '/admin',
    name: 'AdminDashboard',
    component: () => import('@/features/admin/views/AdminDashboardView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/users',
    name: 'AdminUsers',
    component: () => import('@/features/admin/views/AdminUsersView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/organizations',
    name: 'AdminOrganizations',
    component: () => import('@/features/admin/views/AdminOrganizationsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/properties',
    name: 'AdminProperties',
    component: () => import('@/features/admin/views/AdminPropertiesView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/buildings',
    name: 'AdminBuildings',
    component: () => import('@/features/admin/views/AdminBuildingsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/construction',
    name: 'AdminConstruction',
    component: () => import('@/features/admin/views/AdminConstructionView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/banking',
    name: 'AdminBanking',
    component: () => import('@/features/admin/views/AdminBankingView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/loans',
    name: 'AdminLoans',
    component: () => import('@/features/admin/views/AdminLoansView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/property-documents',
    name: 'AdminPropertyDocuments',
    component: () => import('@/features/admin/views/AdminPropertyDocumentsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/property-verifications',
    name: 'AdminPropertyVerifications',
    component: () => import('@/features/admin/views/AdminPropertyVerificationsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    // Company join requests: a company with no admin, and the declined ones a super admin reviews.
    path: '/admin/join-requests',
    name: 'AdminJoinRequests',
    component: () => import('@/features/admin/views/AdminJoinRequestsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/organization-tin-changes',
    name: 'AdminTinChanges',
    component: () => import('@/features/admin/views/AdminTinChangesView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/refunds',
    name: 'AdminRefunds',
    component: () => import('@/features/admin/views/AdminRefundsView.vue'),
    // Sending refunds is finance work: a finance admin opens it too (financeToo).
    meta: { requiresAuth: true, requiresAdmin: true, financeToo: true, noindex: true, hideLayout: true }
  },
  {
    // The books: a super admin or a finance admin, not every admin.
    path: '/admin/ledger',
    name: 'AdminLedger',
    component: () => import('@/features/ledger/AdminLedgerView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, finance: true, noindex: true, hideLayout: true }
  },
  // The admin's own addresses for screens a company also has: an admin stays in the admin portal.
  {
    path: '/admin/profile',
    name: 'AdminProfile',
    component: () => import('@/features/identity/views/UserProfileView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, financeToo: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/purchase-orders/:id',
    name: 'AdminPurchaseOrder',
    component: () => import('@/features/purchase/views/PurchaseOrderDetailsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/loans/:id',
    name: 'AdminLoanApplication',
    component: () => import('@/features/loan/views/LoanApplicationDetailsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/purchase-orders',
    name: 'AdminPurchaseOrders',
    component: () => import('@/features/admin/views/AdminPurchaseOrdersView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/sponsorships',
    name: 'AdminSponsorships',
    component: () => import('@/features/admin/views/AdminSponsorshipsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/exhibition-interests',
    name: 'AdminExhibitionInterests',
    component: () => import('@/features/admin/views/AdminExhibitionInterestsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/outreach',
    name: 'AdminOutreach',
    component: () => import('@/features/admin/views/AdminOutreachView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/sponsorship-reservations',
    name: 'AdminReservations',
    component: () => import('@/features/admin/views/AdminReservationsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/visitors',
    name: 'AdminVisitors',
    component: () => import('@/features/admin/views/AdminVisitorsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/marketplace',
    name: 'AdminMarket',
    component: () => import('@/shared/components/FormModalHost.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true, formHost: 'adminMarket' }
  },
  {
    path: '/admin/seed-data',
    name: 'AdminSeedData',
    component: () => import('@/features/admin/views/AdminSeedDataView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/reports',
    name: 'AdminReports',
    component: () => import('@/features/admin/views/AdminReportsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/enquiries',
    name: 'AdminEnquiries',
    component: () => import('@/features/admin/views/AdminEnquiriesView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/video-feedback',
    name: 'AdminVideoFeedback',
    component: () => import('@/features/admin/views/AdminVideoFeedbackView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/live-broadcasts',
    name: 'AdminLiveBroadcasts',
    component: () => import('@/features/admin/views/AdminLiveBroadcastsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/admin/settings',
    name: 'AdminDisplaySettings',
    component: () => import('@/features/admin/views/AdminSettingsView.vue'),
    meta: { requiresAuth: true, requiresAdmin: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/banking',
    name: 'BankingDashboard',
    component: () => import('@/features/banking/views/BankingDashboardView.vue'),
    meta: { requiresAuth: true, requiresBanker: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/banking/:bankId/credit-products',
    name: 'CreditProducts',
    component: () => import('@/features/banking/views/CreditProductsView.vue'),
    meta: { requiresAuth: true, requiresBanker: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/banking/:bankId/financing-offers',
    name: 'FinancingOffers',
    component: () => import('@/features/banking/views/FinancingOffersView.vue'),
    meta: { requiresAuth: true, requiresBanker: true, noindex: true, hideLayout: true }
  },
  {
    path: '/marketplace/properties/:id/purchase',
    name: 'PurchaseOrderCreate',
    component: () => import('@/features/purchase/views/PurchaseOrderCreateView.vue'),
    // Public on purpose: a visitor signs up (Google, phone, or WhatsApp code) inside the wizard.
    meta: { noindex: true }
  },
  {
    path: '/workspace/purchases',
    name: 'PurchaseOrders',
    component: () => import('@/features/purchase/views/PurchaseOrdersView.vue'),
    meta: { requiresAuth: true, requiresBuyer: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/purchases/:id',
    name: 'PurchaseOrderDetails',
    component: () => import('@/features/purchase/views/PurchaseOrderDetailsView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/loans',
    name: 'LoanApplications',
    component: () => import('@/features/loan/views/LoanApplicationsView.vue'),
    meta: { requiresAuth: true, requiresBuyer: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/loans/:id',
    name: 'LoanApplicationDetails',
    component: () => import('@/features/loan/views/LoanApplicationDetailsView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/banking/loan-applications',
    name: 'BankLoanApplications',
    component: () => import('@/features/banking/views/BankLoanApplicationsView.vue'),
    meta: { requiresAuth: true, requiresBanker: true, noindex: true, hideLayout: true }
  },
  {
    // A company's buildings, in its workspace. (An admin's are at /admin/buildings.)
    path: '/workspace/buildings',
    name: 'Buildings',
    component: () => import('@/features/property/views/BuildingsView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    // A visitor who opens /buildings lands on the public marketplace, which lists buildings
    // (grouped by company) alongside properties — buildings have no public index of their own,
    // so this is where they are browsed. Signed-in users keep going to their own buildings:
    // an admin to the admin portal, a company to its workspace. (Returning a plain path lets the
    // /am mirror localise it, so /am/buildings sends an Amharic visitor to /am/marketplace/properties.)
    path: '/buildings',
    redirect: () => {
      const auth = useAuthStore()
      if (!auth.isAuthenticated) return PROPERTIES_PATH
      return auth.isAdmin ? '/admin/buildings' : '/workspace/buildings'
    }
  },
  {
    path: '/workspace/construction',
    name: 'ConstructionDashboard',
    component: () => import('@/features/construction/views/ConstructionDashboardView.vue'),
    meta: { requiresAuth: true, requiresRealtor: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/construction/projects',
    name: 'ConstructionProjects',
    component: () => import('@/features/construction/views/ConstructionProjectsView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/construction/my-tasks',
    name: 'ConstructionMyTasks',
    component: () => import('@/features/construction/views/MyTasksView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/construction/projects/:id',
    name: 'ConstructionProjectDetails',
    component: () => import('@/features/construction/views/ConstructionProjectDetailsView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/construction/projects/:id/orders',
    name: 'ConstructionProjectOrders',
    component: () => import('@/features/construction/views/ProjectOrdersView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/construction/projects/:id/boq',
    name: 'ConstructionBoQ',
    component: () => import('@/features/construction/views/ConstructionBoQView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/construction/orders',
    name: 'MaterialOrders',
    component: () => import('@/features/construction/views/MaterialOrdersView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/construction/orders/:id',
    name: 'MaterialOrderDetails',
    component: () => import('@/features/construction/views/MaterialOrdersView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/construction/inventory',
    name: 'MaterialInventory',
    component: () => import('@/features/construction/views/MaterialInventoryView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/construction/usage',
    name: 'MaterialUsage',
    component: () => import('@/features/construction/views/MaterialUsageView.vue'),
    meta: { requiresAuth: true, noindex: true, hideLayout: true }
  },
  {
    path: '/workspace/supply',
    name: 'SupplierDashboard',
    component: () => import('@/features/construction/views/SupplierDashboardView.vue'),
    meta: { requiresAuth: true, requiresSupplier: true, noindex: true, hideLayout: true }
  },
  {
    path: '/ethiopia-real-estate-market',
    name: 'EthiopiaRealEstateMarket',
    component: () => import('@/features/marketplace/views/EthiopiaRealEstateMarketView.vue')
  },
  {
    path: '/privacy',
    name: 'PrivacyPolicy',
    component: () => import('@/shared/views/PrivacyPolicyView.vue')
  },
  // How to delete an account and its data: the address given to Google Play and the App Store.
  {
    path: '/delete-account',
    name: 'DeleteAccount',
    component: () => import('@/shared/views/DeleteAccountView.vue')
  },
  {
    path: '/terms',
    name: 'TermsOfUse',
    component: () => import('@/shared/views/TermsOfUseView.vue')
  },
  {
    path: '/cookies',
    name: 'CookiePolicy',
    component: () => import('@/shared/views/CookiePolicyView.vue')
  },
  {
    path: '/legal',
    name: 'LegalHub',
    component: () => import('@/shared/views/LegalHubView.vue')
  },
  // A dedicated confirmation URL for the interest forms: it gives the conversion a
  // page of its own to track and something shareable, which an inline success
  // message inside the form cannot. noindex because it is a post-submit
  // confirmation, not a page anyone should reach from search.
  {
    path: '/thank-you',
    name: 'ThankYou',
    component: () => import('@/shared/views/ThankYouView.vue'),
    meta: { noindex: true }
  },
  // Must stay last: vue-router matches in declaration order, so this only runs
  // once every real route has failed. Without it an unknown URL rendered an
  // empty <router-view> — a blank page that crawlers index as a soft 404.
  // nginx serves the SPA shell with HTTP 200 for any path and cannot know which
  // client routes exist, so `noindex` is what actually keeps these out of the
  // index; the visible page tells the person what happened.
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/shared/views/NotFoundView.vue'),
    meta: { noindex: true }
  }
]

/**
 * The same routes again under each locale prefix.
 *
 * One definition, mirrored, so a route added above exists in every language without
 * anybody remembering to add it twice. Names are namespaced (`am:Home`) because Vue
 * Router requires them unique, and `meta.locale` is what the guards below read.
 *
 * A mirrored route is `noindex` unless `amSeoByRouteName` has a real translated title for
 * it. The page still works — an Amharic visitor can browse the whole site under `/am` —
 * it simply is not offered to search engines as an Amharic page when it is not one.
 */
/**
 * A redirect of a mirrored route stays in its language: `/am/register-company` goes to
 * `/am/register`, not to the English page. Without this a visitor who opens an Amharic address
 * that redirects (an old link, a short link, a page that asks them to sign in) lands in English.
 */
function redirectInLanguage(redirect, locale) {
  return (to) => {
    const target = typeof redirect === 'function' ? redirect(to) : redirect
    if (typeof target === 'string') return localeFromPath(target) === DEFAULT_URL_LOCALE ? pathForLocale(target, locale) : target
    if (target?.path && localeFromPath(target.path) === DEFAULT_URL_LOCALE) return { ...target, path: pathForLocale(target.path, locale) }
    if (target?.name && !String(target.name).includes(':')) return { ...target, name: `${locale}:${target.name}` }
    return target
  }
}

function localizedRoutes(baseRoutes) {
  const mirrored = []
  for (const locale of URL_LOCALES) {
    const prefix = localePrefix(locale)
    const seoForLocale = locale === 'am' ? amSeoByRouteName : {}
    for (const route of baseRoutes) {
      const translated = route.name ? seoForLocale[route.name] : undefined
      mirrored.push({
        ...route,
        path: route.path === '/' ? prefix : `${prefix}${route.path}`,
        name: route.name ? `${locale}:${route.name}` : undefined,
        ...(route.redirect ? { redirect: redirectInLanguage(route.redirect, locale) } : {}),
        meta: {
          ...route.meta,
          locale,
          baseName: route.name,
          // An alias keeps pointing at its owner, in the same language.
          ...(route.meta?.canonicalPath
            ? { canonicalPath: pathForLocale(route.meta.canonicalPath, locale) }
            : {}),
          ...(translated && translated.index !== false ? {} : { noindex: true })
        }
      })
    }
  }
  return [...baseRoutes, ...mirrored]
}

const router = createRouter({
  history: createWebHistory(),
  routes: localizedRoutes(routes),
  scrollBehavior(to, _from, _savedPosition) {
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' }
    }
    return { top: 0 }
  }
})

// A route's code is a lazily-imported chunk whose filename carries a content hash.
// After a redeploy those hashes change, so a browser holding a cached index.html (Safari
// is especially aggressive here) requests a chunk that no longer exists (404) and the
// dynamic import() rejects — the target route silently renders blank. Detect that and
// reload once to fetch the fresh index.html + chunks. A sessionStorage guard keyed by the
// path prevents a reload loop if the failure is not actually stale-chunk related.
router.onError((error, to) => {
  const msg = String(error && error.message)
  const isChunkLoadError =
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) || // Safari's wording
    /'text\/html' is not a valid JavaScript MIME type/i.test(msg)
  if (!isChunkLoadError) return
  const path = (to && to.path) || location.pathname
  const key = `chunk-reload:${path}`
  try {
    if (sessionStorage.getItem(key)) return // already tried a reload for this path
    sessionStorage.setItem(key, '1')
  } catch {
    /* private mode / storage blocked — still attempt the reload below */
  }
  // Reload with a one-off cache-busting query. A plain reload can re-hit the *same* stale
  // index.html from the HTTP cache (iOS Safari heuristically caches the shell and won't
  // revalidate), so the dead chunk 404s again. A never-before-seen URL forces a fresh fetch of
  // index.html (nginx serves the SPA shell for any path), which references current chunk hashes.
  const base = (to && to.fullPath ? to.fullPath : location.pathname + location.search).replace(
    /([?&])_cb=\d+(&|$)/,
    (_m, p1, p2) => (p2 === '&' ? p1 : ''),
  )
  const sep = base.includes('?') ? '&' : '?'
  window.location.assign(`${base}${sep}_cb=${Date.now()}`)
})

// Clear the one-shot reload guard once a navigation actually succeeds, and strip the cache-bust
// param from the address bar so it isn't shared/bookmarked.
// Whatever was open over the previous page does not follow to the next one.
// (afterEach also runs for a navigation the guard cancelled, which is how the pop-up opens.)
router.afterEach((to, from, failure) => {
  if (!failure) closePortalDetail()
})

router.afterEach((to) => {
  try {
    sessionStorage.removeItem(`chunk-reload:${to.path}`)
  } catch {
    /* ignore */
  }
  if (typeof window !== 'undefined' && /[?&]_cb=\d+/.test(window.location.search)) {
    const url = new URL(window.location.href)
    url.searchParams.delete('_cb')
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
  }
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  const localeStore = useLocaleStore()

  // The address decides the language, not a stored preference. Auto-redirecting a visitor
  // to their remembered language would send Googlebot (which crawls as an anonymous US
  // visitor) somewhere other than the URL it asked for, and would make a shared link open
  // in a different language for the recipient than the sender. So: `/am` is Amharic,
  // anything else is the reader's own preference, except that a stored `am` falls back to
  // English because Amharic now lives at its own address.
  // Internal links are written unprefixed (`to="/properties"`), so following one from
  // inside `/am` would drop the reader back into English mid-visit. Rather than rewrite
  // every RouterLink in the app, the prefix is carried across here.
  //
  // The one navigation that is allowed to leave is the language switcher, and it is
  // recognised by what it targets rather than by a flag: it always pushes precisely the
  // English twin of the page you are on. Any other link goes somewhere else, so it keeps
  // the prefix. A link that does happen to point at the current page's twin is a language
  // switch by any reasonable reading.
  // Where the guard sends someone else (sign in first, not your page), in the language they came in.
  const stay = (target) => (to.meta?.locale ? redirectInLanguage(target, to.meta.locale)(to) : target)
  const stayPath = (path) => router.resolve(stay({ path })).path
  const fromLocale = localeFromPath(from.path)
  const toLocale = localeFromPath(to.path)
  if (
    fromLocale !== DEFAULT_URL_LOCALE &&
    toLocale === DEFAULT_URL_LOCALE &&
    to.path !== pathForLocale(from.path, DEFAULT_URL_LOCALE)
  ) {
    next({
      path: pathForLocale(to.path, fromLocale),
      query: to.query,
      hash: to.hash,
      replace: true
    })
    return
  }

  const urlLocale = localeFromPath(to.path)
  const wanted =
    urlLocale === DEFAULT_URL_LOCALE && URL_LOCALES.includes(localeStore.currentLocale)
      ? DEFAULT_URL_LOCALE
      : urlLocale === DEFAULT_URL_LOCALE
        ? localeStore.currentLocale
        : urlLocale
  if (localeStore.currentLocale !== wanted) await localeStore.setLocale(wanted)

  // A card inside the admin portal or the workspace opens as a pop-up over the page the person
  // is on: it neither leaves for the public site nor replaces the portal page.
  const detail = detailFor(to, from, authStore)
  if (detail) {
    openPortalDetail(detail)
    next(false)
    return
  }

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next(stay({ name: 'Login', query: { redirect: to.fullPath } }))
  } else if (to.meta.requiresAuth && mustChangePassword.value && to.path !== stayPath(accountProfile(authStore))) {
    // Signed in with the shared starting password: nothing else opens until it is changed.
    next(stay({ path: accountProfile(authStore) }))
  } else if (to.meta.requiresRealtor && !authStore.hasRole('REALTOR')) {
    next(stay(to.meta.realtorElse ? { path: to.meta.realtorElse } : { name: 'Dashboard' }))
  } else if (to.meta.finance && !canSeeFinance(authStore)) {
    // The ledger is for the owner and finance; another admin goes back to their own home.
    next(stay({ path: authStore.isAdmin ? '/admin' : '/workspace' }))
  } else if (to.meta.requiresAdmin && !to.meta.finance && !authStore.isAdmin && !(to.meta.financeToo && canSeeFinance(authStore))) {
    next(stay({ name: 'Dashboard' }))
  } else if (authStore.isAdmin && /^\/(am\/)?workspace(\/|$)/.test(to.path)) {
    // An admin stays in the admin portal: a workspace address opens its admin twin.
    next({ path: adminTwin(to.path), query: to.query, hash: to.hash })
  } else if (to.meta.requiresBanker && !authStore.hasRole('BANKER')) {
    next(stay({ name: 'Dashboard' }))
  } else if (to.meta.requiresBuyer && !authStore.hasRole('BUYER')) {
    next(stay({ name: 'Dashboard' }))
  } else if (to.meta.requiresSupplier && !authStore.hasRole('SUPPLIER')) {
    next(stay({ name: 'Dashboard' }))
  } else {
    next()
  }
})

router.afterEach((to) => {
  const locale = to.meta.locale || DEFAULT_URL_LOCALE
  const baseName = to.meta.baseName || to.name
  const translated = locale === 'am' ? amSeoByRouteName[baseName] : undefined
  // Falls back to the English entry for a `/am` page with no translation: those are
  // `noindex`, so this only ever decides what the browser tab says.
  const written = translated || seoByRouteName[baseName]
  const found = written || (locale === 'am' ? amDefaultSeo : defaultSeo)
  // A title or description names the Expo's dates by placeholder (shared/expoDates.js).
  const seo = { ...found, title: fillExpo(found.title), description: fillExpo(found.description) }
  const canonical = canonicalUrlForRoute(to)

  // Alternates only where the page is genuinely published and indexable in both
  // languages — that is, an English route that is indexable and has an Amharic entry.
  const indexableInBoth = !to.meta.noindex && Boolean(amSeoByRouteName[baseName]) && amSeoByRouteName[baseName].index !== false
  applyHreflangAlternates(
    to.meta.canonicalPath || to.path,
    indexableInBoth ? ['en', 'am'] : []
  )

  // Breadcrumbs are owned by the detail views, which set them once their data
  // arrives. Clearing here rather than in each view's onUnmounted avoids a stale
  // trail surviving onto the next page: unmount and mount ordering between two
  // router-view components is not guaranteed, but this always runs before the
  // incoming view has fetched anything.
  removeBreadcrumbJsonLd()
  ensureLinkTag('canonical', canonical)
  ensureMetaTag('og:url', 'property').setAttribute('content', canonical)

  if (to.meta.noindex) {
    applyNoindexRobots()
  } else {
    applyIndexableRobots()
  }

  document.title = seo.title
  // A page with no written title takes it from its own heading, in the reader's language.
  if (written) stopFollowingHeading()
  else followHeading(to.path, seo.title)
  ensureMetaTag('description').setAttribute('content', seo.description)
  ensureMetaTag('og:title', 'property').setAttribute('content', seo.title)
  ensureMetaTag('og:description', 'property').setAttribute('content', seo.description)
  ensureMetaTag('twitter:title').setAttribute('content', seo.title)
  ensureMetaTag('twitter:description').setAttribute('content', seo.description)

  const defaultOgImage = `${getPublicSiteUrl()}/images/branding/ethio-build-connect-banner.png`
  ensureMetaTag('og:image', 'property').setAttribute('content', defaultOgImage)
  ensureMetaTag('twitter:image').setAttribute('content', defaultOgImage)

  // GA4's automatic page_view only covers the initial document load; client-side
  // navigations have to be sent here. Detail views (property, organization,
  // building) overwrite document.title asynchronously once their data lands, so
  // the title is read from the route's static SEO map rather than the DOM to keep
  // the hit deterministic. Path only — query strings carry filter state that
  // would fragment the report.
  trackPageView(to.path, seo.title)
})

// The server can refuse an account already inside a portal (it was on the starting password before
// this browser knew): leave the page it is on for its profile, where the password is changed.
watch(mustChangePassword, (required) => {
  const here = router.currentRoute.value
  const auth = useAuthStore()
  if (required && here.meta?.requiresAuth && auth.isAuthenticated) {
    router.replace({ path: accountProfile(auth) }).catch(() => {})
  }
})

export default router
