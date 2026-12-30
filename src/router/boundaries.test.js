import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

/**
 * The boundary between the public site and the portals, checked on every test run.
 *
 * A page of the public site shows a signed-in admin or company user what it shows a visitor.
 * Buttons that manage a record (create, edit, review, "manage in admin") live in the admin portal
 * and the workspace only. The two sides share no record screen: a portal shows a record with its
 * own view (features/portal/records), a public page is built for a visitor and nothing else.
 *
 * This reads the router, takes every page that is not a portal page, follows its components, and
 * fails on anything that is shown by role or links into a portal.
 */
const SRC = path.resolve(__dirname, '..')
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8')

/** Deliberate exceptions, each with its reason. */
const ALLOWED = {
  // The one entrance from the public site to the account's portal, and the account menu.
  'shared/components/NavBar.vue': 'entrance to the portal',
  'shared/components/UserDropdown.vue': 'account menu',
  // Broadcasting page: a public page whose role list depends on who is broadcasting.
  'features/exhibition/views/GoLiveView.vue': 'broadcaster role list',
  // Buyer checkout: tells a signed-in non-buyer why it cannot buy.
  'features/purchase/views/PurchaseOrderCreateView.vue': 'buyer checkout',
  // A sent quote request: the link to follow it in the sender's own account (workspace, My quotes).
  'features/market/components/QuoteRequestSheet.vue': 'follow a request just sent'
}

/**
 * The only public pages a portal pop-up may show, each with its reason. They are forms: the one
 * implementation of an action a signed-in buyer or company also takes (rule 12, reuse). Records and
 * browse lists are never on this list: the portals have their own (features/portal/records).
 */
const SHARED_ACTION_FORMS = {
  'features/market/views/ProductOrderCreateView.vue': 'placing an order',
  'features/purchase/views/PurchaseOrderCreateView.vue': 'starting a property purchase',
  'features/identity/views/RegisterCompanyView.vue': 'registering a company',
  'features/reservation/views/ReservationStatusView.vue': "an exhibitor's own reservation: what is due, the agreement",
  'features/reservation/views/ReservePackageView.vue': 'a company reserving its expo package'
}

function publicPages() {
  const router = read('router/index.js')
  const pages = new Set()
  for (const m of router.matchAll(/\{\s*path:\s*'([^']+)',(.*?)\n {2}\}/gs)) {
    const [, p, body] = m
    const meta = (body.match(/meta:\s*\{([^}]*)\}/) || [])[1] || ''
    const component = (body.match(/import\('@\/([^']+)'\)/) || [])[1]
    const portal = p === '/admin' || p.startsWith('/admin/') || (meta.includes('requiresAuth: true') && meta.includes('hideLayout: true'))
    if (component && !portal) pages.add(component)
  }
  return pages
}

function components(file) {
  const dir = path.dirname(file)
  const out = []
  for (const m of read(file).matchAll(/(?:from|import\()\s*'(@\/[^']+\.vue|\.{1,2}\/[^']+\.vue)'/g)) {
    const t = m[1].startsWith('@/') ? m[1].slice(2) : path.normalize(path.join(dir, m[1]))
    if (fs.existsSync(path.join(SRC, t))) out.push(t)
  }
  return out
}

/** Taking part (bid on a tender) is a visitor's action, like "order now": it may lead into the workspace. */
const PARTICIPATION = /\/bids\//

const BY_ROLE = /authStore\.isAdmin|authStore\.hasRole\(|auth\.isAdmin|auth\.hasRole\(/
const INTO_PORTAL = /(?:to|href)="[^"]*['`(]\/(admin|workspace)(\/|['`)?])/

function routes() {
  const out = []
  for (const m of read('router/index.js').matchAll(/\{\s*path:\s*'([^']+)',(.*?)\n {2}\}/gs)) {
    const [, p, body] = m
    const meta = (body.match(/meta:\s*\{([^}]*)\}/) || [])[1] || ''
    out.push({ path: p, meta, component: (body.match(/import\('@\/([^']+)'\)/) || [])[1], redirect: /redirect:/.test(body) })
  }
  return out
}

function closure(start) {
  const seen = new Set()
  const stack = [...start]
  while (stack.length) {
    const f = stack.pop()
    if (seen.has(f)) continue
    seen.add(f)
    stack.push(...components(f))
  }
  return seen
}

function allVue(dir = '') {
  const out = []
  for (const e of fs.readdirSync(path.join(SRC, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...allVue(rel))
    else if (/\.(vue|js|ts)$/.test(e.name) && !/\.test\./.test(e.name)) out.push(rel)
  }
  return out
}

/** Signed-in pages that keep the public layout, each with its reason. */
const SIGNED_IN_ON_PUBLIC_LAYOUT = {
  // Never rendered: the router sends it to the account's portal.
  '/dashboard': 'redirects into the portals'
}

describe('public site / portal boundary', () => {
  it('keeps every signed-in page inside a portal, and every admin page admin-only', () => {
    const wrong = []
    for (const r of routes()) {
      if (r.redirect && !r.component) continue
      const auth = r.meta.includes('requiresAuth: true')
      const hidden = r.meta.includes('hideLayout: true')
      if (auth && !hidden && !SIGNED_IN_ON_PUBLIC_LAYOUT[r.path]) wrong.push(`${r.path}: signed-in page on the public layout`)
      if ((r.path === '/admin' || r.path.startsWith('/admin/')) && !(auth && hidden && r.meta.includes('requiresAdmin: true'))) wrong.push(`${r.path}: admin page must be requiresAuth + requiresAdmin + hideLayout`)
    }
    expect(wrong, wrong.join('\n')).toEqual([])
  })

  it('uses the app\'s own pop-ups, never the browser\'s alert, confirm or prompt boxes', () => {
    const found = []
    for (const f of allVue()) {
      if (f === path.join('shared', 'dialogs.js')) continue
      read(f).split('\n').forEach((line, i) => {
        if (/^\s*(\/\/|\*)/.test(line)) return
        if (/(?<![\w.$])(window\.)?(alert|confirm|prompt)\(/.test(line) && !/function confirm\(/.test(line)) found.push(`${f}:${i + 1}  ${line.trim().slice(0, 100)}`)
      })
    }
    expect(found, `Use confirmDialog / promptDialog / notify from shared/dialogs.js:\n${found.join('\n')}`).toEqual([])
  })

  it('shares no record screen between the public site and the portals', () => {
    const pub = publicPages()
    const wrong = []
    // The portals' record views, and the two pages that show them by address, use no public page.
    const portalSide = [...allVue(path.join('features', 'portal')), 'features/workspace/views/PortalFrameView.vue', 'features/admin/views/AdminFrameView.vue'].filter((f) => f.endsWith('.vue'))
    for (const f of portalSide) for (const c of closure([f])) if (pub.has(c)) wrong.push(`${f} uses the public page ${c}`)
    // What the pop-up shows is a portal view, or one of the listed action forms; nothing else public.
    for (const c of components('shared/components/PortalDetailPopUp.vue')) {
      if (pub.has(c) && !SHARED_ACTION_FORMS[c]) wrong.push(`the pop-up shows the public page ${c}`)
    }
    // The pop-up shows a record with the portal's own view.
    const popUp = read('shared/components/PortalDetailPopUp.vue')
    for (const frame of ['property', 'building', 'listing', 'tender', 'organization']) {
      const line = popUp.split('\n').find((l) => new RegExp(`^\\s*${frame}: defineAsyncComponent`).test(l)) || ''
      if (!/features\/portal\/records\//.test(line)) wrong.push(`the pop-up's "${frame}" record is not a portal record view`)
    }
    // And no public page reaches into the portals' code.
    for (const f of closure(pub)) {
      if (ALLOWED[f]) continue
      if (/from '@\/features\/(portal|admin)\/|WorkspaceLayout|AdminLayout/.test(read(f))) wrong.push(`${f} (public) uses portal code`)
    }
    expect(wrong, wrong.join('\n')).toEqual([])
  })

  it('opens no page of the app in a new tab from a portal screen', () => {
    const portalPages = routes().filter((r) => r.component && (r.path === '/admin' || r.path.startsWith('/admin/') || (r.meta.includes('requiresAuth: true') && r.meta.includes('hideLayout: true')))).map((r) => r.component)
    const found = []
    for (const f of [...closure(portalPages)].sort()) {
      const lines = read(f).split('\n')
      lines.forEach((line, i) => {
        if (!/target="_blank"|window\.open\(/.test(line)) return
        const tag = lines.slice(Math.max(0, i - 4), i + 2).join(' ')
        // Files (a licence, a slip, an agreement) and other websites do open in a new tab.
        const fileOrExternal = /mediaUrl\(|\.website|googleMaps|portfolioUrl|checkoutUrl|slipHref|agreementUrl|openstreetmap|item\.href|l\.href|img\.src|d\.url|downloadHref|sourceUrl|https?:\/\//.test(tag)
        // The one deliberate way out: "View site" in the portal header.
        const viewSite = /href="\/"/.test(tag)
        if (!fileOrExternal && !viewSite) found.push(`${f}:${i + 1}  ${line.trim().slice(0, 100)}`)
      })
    }
    expect(found, `Open it in the pop-up instead (router/portalDetail.js):\n${found.join('\n')}`).toEqual([])
  })

  it('shows nothing by role, and links into no portal, on a public page', () => {
    const seen = new Set()
    const stack = [...publicPages()]
    while (stack.length) {
      const f = stack.pop()
      if (seen.has(f)) continue
      seen.add(f)
      stack.push(...components(f))
    }
    const leaks = []
    for (const f of [...seen].sort()) {
      if (ALLOWED[f]) continue
      const source = read(f)
      const template = source.slice(0, source.lastIndexOf('</template>'))
      template.split('\n').forEach((line, i) => {
        const conditional = /v-(if|else-if|show)=/.test(line)
        const leak = (conditional && BY_ROLE.test(line)) || (INTO_PORTAL.test(line) && !PARTICIPATION.test(line))
        if (leak) leaks.push(`${f}:${i + 1}  ${line.trim().slice(0, 110)}`)
      })
    }
    // Nor in the script: a computed that decides by role is the same leak.
    for (const f of [...seen].sort()) {
      if (ALLOWED[f]) continue
      const source = read(f)
      if (BY_ROLE.test(source)) leaks.push(`${f}: decides what to show by role`)
    }
    expect(leaks, `Portal-only UI on a public page:\n${leaks.join('\n')}`).toEqual([])
  })

  it('reads a company for the public page from the public address, not the signed-in one', () => {
    // The owner, 2026-12-22: an address that asks for sign-in is never opened for the public site.
    const page = read('features/marketplace/views/OrganizationDetailView.vue')
    expect(page).toContain('`/public/organizations/by-slug/')
    expect(page).not.toMatch(/[`'"]\/organizations\/by-slug\//)
  })

  it('lists the money screens under Finance, and the moderation queues under Media, in the admin menu', () => {
    const layout = read('features/admin/components/AdminLayout.vue')
    const group = (key) => {
      const start = layout.indexOf(`key: '${key}'`)
      return layout.slice(start, layout.indexOf('\n  },', start))
    }
    for (const path of ['/admin/ledger', '/admin/refunds', '/admin/banking', '/admin/loans']) {
      expect(group('finance'), `${path} belongs under Finance`).toContain(`path: '${path}'`)
    }
    expect(group('marketplace')).not.toContain("path: '/admin/refunds'")
    expect(group('system')).toContain("path: '/admin/seed-data'")
    // Moderation queues sit together.
    for (const path of ['/admin/live-broadcasts', '/admin/video-feedback', '/admin/reports']) {
      expect(group('media'), `${path} belongs under Media`).toContain(`path: '${path}'`)
    }
  })

  it('keeps every signed-in page inside a portal (/admin or /workspace)', () => {
    const router = read('router/index.js')
    const outside = []
    for (const m of router.matchAll(/\{\s*path:\s*'([^']+)',(.*?)\n {2}\}/gs)) {
      const [, p, body] = m
      if (/redirect/.test(body) || !/requiresAuth: true/.test(body)) continue
      if (!/^\/(admin|workspace)(\/|$)/.test(p)) outside.push(p)
    }
    expect(outside).toEqual([])
  })

  // The owner's rule (2026-12-20): a list of records in a portal is the shared table, so every
  // list searches, filters, sorts and pages the same way. A table that is not a list of records
  // is named here with its reason.
  const OWN_TABLE = {
    'shared/components/DataTable.vue': 'the shared table itself',
    'features/construction/views/ConstructionBoQView.vue': 'the bill editor: a form with a field in every cell and a totals row',
    'features/market/views/BidFormView.vue': 'the price breakdown a bidder types into',
    'features/market/views/MarketCompareView.vue': 'public: products side by side, one column each',
    'features/property/views/PropertyCompareView.vue': 'public: properties side by side, one column each',
    'features/market/views/MarketListingDetailView.vue': 'public: the specification of one product',
    'features/marketplace/views/EthiopiaRealEstateMarketView.vue': 'public: figures inside an article',
    'shared/views/CookiePolicyView.vue': 'public: the cookies listed in the policy text'
  }

  it('draws every table through the shared DataTable, never one written into a screen', () => {
    const own = allVue().filter((f) => f.endsWith('.vue') && /<table[\s>]/.test(read(f)))
    const strangers = own.filter((f) => !OWN_TABLE[f.split(path.sep).join('/')])
    expect(strangers, 'use shared/components/DataTable.vue, or name the table in OWN_TABLE with its reason').toEqual([])
    // An entry that no longer has a table is removed, so the list stays true.
    const listed = Object.keys(OWN_TABLE).filter((f) => !own.map((o) => o.split(path.sep).join('/')).includes(f))
    expect(listed).toEqual([])
  })

  // A portal page that lists records does it with the shared table. A page that has no list of
  // records says here what it is instead, so a new portal page cannot quietly list records its
  // own way: it uses the table or is named with its reason.
  const PORTAL_PAGE_WITHOUT_TABLE = {
    'features/admin/views/AdminDashboardView.vue': 'a dashboard: counts and what waits',
    'features/admin/views/AdminFrameView.vue': 'the frame a record opens in',
    'features/admin/views/AdminSettingsView.vue': 'settings; its lists are tables inside its panels',
    'features/auth/views/OnboardingRoleView.vue': 'a form: pick a workspace role, then join or register a company',
    'features/banking/views/BankingDashboardView.vue': 'a dashboard and the bank\'s own form',
    'features/construction/views/ConstructionDashboardView.vue': 'a dashboard: a few recent items',
    'features/construction/views/SupplierDashboardView.vue': 'a dashboard: a few recent items',
    'features/enquiry/views/MyEnquiriesView.vue': 'holds EnquiryList, which is the table',
    'features/identity/views/RegisterAgentView.vue': 'a form',
    'features/identity/views/RegisterCompanyView.vue': 'a form',
    'features/identity/views/UserProfileView.vue': 'a form',
    'features/loan/views/LoanApplicationDetailsView.vue': 'one application and its history',
    'features/property/views/AgentMessagesView.vue': 'conversations are a chat; its enquiries tab is EnquiryList, the table',
    'features/property/views/SubmitPropertyView.vue': 'a form',
    'features/purchase/views/PurchaseOrderDetailsView.vue': 'one order: its steps and agreements',
    'features/workspace/views/PortalFrameView.vue': 'the frame a record opens in',
    'features/workspace/views/WorkspaceView.vue': 'the workspace home: tiles',
    'shared/components/FormModalHost.vue': 'opens a form over the list behind it'
  }

  it('lists records in a portal page through the shared DataTable', () => {
    const router = read('router/index.js')
    const pages = new Set()
    for (const m of router.matchAll(/path:\s*'(\/(?:admin|workspace)[^']*)',(.*?)\n {2}\}/gs)) {
      const component = (m[2].match(/import\('@\/([^']+)'\)/) || [])[1]
      if (component) pages.add(component)
    }
    expect(pages.size).toBeGreaterThan(40)
    const without = [...pages].filter((f) => !/<(DataTable|AdminDataTable|EnquiryList)[\s>]/.test(read(f)))
    const unexplained = without.filter((f) => !PORTAL_PAGE_WITHOUT_TABLE[f]).sort()
    expect(unexplained, 'list its records with shared/components/DataTable.vue, or name the page in PORTAL_PAGE_WITHOUT_TABLE with what it is').toEqual([])
  })

  // One search box for a list. A table has its own; a search the server applies sits inside the
  // table's toolbar and the table's own is switched off. A search box beside a table that is not
  // for that table (a picker in a form) is named here.
  const OTHER_SEARCH_BESIDE_A_TABLE = {
    'features/admin/views/AdminReservationsView.vue': 'the organization picker in the "new reservation" form',
    'features/market/views/DeveloperTenderDetailView.vue': 'the picker for companies to invite'
  }

  // The owner, 2026-12-25: every table is a full data table. What the shared table gives (the row
  // number, Export, a filter for every column) is not switched off or written again in a screen.
  it('keeps every table a full data table: no screen switches the numbers or Export off, or exports by itself', () => {
    const screens = allVue().filter((f) => f.endsWith('.vue') && !f.endsWith('DataTable.vue'))
    const off = screens.filter((f) => /<DataTable\b[^>]*:(numbered|exportable)="false"/s.test(read(f)))
    expect(off, 'the row number and Export belong to every table').toEqual([])
    const own = screens.filter((f) => /<DataTable[\s>]/.test(read(f)) && /from '@\/shared\/utils\/tableExport'/.test(read(f)))
    expect(own, 'the table exports; a screen does not').toEqual([])
  })

  // The owner, 2026-12-25: a list the server pages is searched, filtered and sorted by the server
  // too, over the whole list. A table that only pages on the server (`:total-pages`) searched the
  // one page it had loaded.
  // The owner, 2026-12-25: a table only shows records. Nothing is typed, ticked or chosen in a
  // cell (a note, a reference, a quantity, a record's own fields): the row keeps a button and the
  // fields open in a pop-up (`shared/components/RowActionForm.vue`, or a `PopUpForm`).
  it('keeps every table read-only: no input, tick box or select in a cell', () => {
    // A pop-up written in the cell holds its own `<template>`, which ends the cell as this reads it:
    // everything from where the pop-up opens is inside it.
    const inPopUp = /<(PopUpForm|PopUp)\b[\s\S]*$|<RowActionForm\b[^>]*\/>/g
    const typed = []
    for (const f of allVue()) {
      if (!f.endsWith('.vue') || f.endsWith('DataTable.vue')) continue
      const text = read(f)
      for (const table of text.matchAll(/<(DataTable|AdminDataTable)\b[\s\S]*?<\/\1>/g)) {
        for (const cell of table[0].matchAll(/<template #(cell-[\w-]+|expanded)[^>]*>([\s\S]*?)<\/template>/g)) {
          if (/<(input|textarea|select)\b/.test(cell[2].replace(inPopUp, ''))) typed.push(`${f.split(path.sep).join('/')} #${cell[1]}`)
        }
      }
    }
    expect(typed, 'open the fields in a pop-up: RowActionForm').toEqual([])
  })

  // These still page the older way and are to be moved over, each with its server list. Nothing
  // is added here: a new list uses `useServerTable`.
  const STILL_PAGED_THE_OLDER_WAY = [
    'features/admin/views/AdminEnquiriesView.vue',
    'features/admin/views/AdminExhibitionInterestsView.vue',
    'features/admin/views/AdminMarketView.vue',
    'features/admin/views/AdminOutreachView.vue',
    'features/admin/views/AdminReportsView.vue',
    'features/admin/views/AdminReservationsView.vue',
    'features/admin/views/AdminVisitorsView.vue',
    'features/enquiry/components/EnquiryList.vue',
    'features/portal/records/BrowseRecords.vue',
    'features/purchase/views/PurchaseOrdersView.vue',
    'features/purchase/views/SellerPurchaseOrdersView.vue'
  ]
  it('lets the server search and sort a list it pages: no new table pages the older way', () => {
    const older = allVue()
      .filter((f) => f.endsWith('.vue') && !f.endsWith('DataTable.vue') && /:total-pages=/.test(read(f)))
      .map((f) => f.split(path.sep).join('/'))
      .sort()
    expect(older, 'use `server` + `@query` (shared/api/serverTable.js)').toEqual(STILL_PAGED_THE_OLDER_WAY)
  })

  it('shows one search box for a list, inside the shared table', () => {
    const doubled = []
    for (const f of allVue().filter((x) => x.endsWith('.vue'))) {
      const file = f.split(path.sep).join('/')
      if (file === 'shared/components/DataTable.vue' || OTHER_SEARCH_BESIDE_A_TABLE[file]) continue
      const source = read(f)
      if (!/<(DataTable|AdminDataTable)[\s>]/.test(source)) continue
      const template = source.split('<script')[0]
      const outside = template.replace(/<template #toolbar>[\s\S]*?<\/template>/g, '')
      if (/<input[^>]*type="search"|<AdminFilterBar\b/.test(outside)) doubled.push(file)
      // A search in the toolbar means the table's own is off for that table.
      const inToolbar = (template.match(/<template #toolbar>[\s\S]*?<\/template>/g) || []).filter((t) => /type="search"/.test(t)).length
      const off = (template.match(/:searchable="false"/g) || []).length
      if (inToolbar > off) doubled.push(`${file} (a search in the toolbar, but the table's own is still on)`)
    }
    expect(doubled, 'put the search in the table\'s #toolbar with :searchable="false", or use the table\'s own search').toEqual([])
  })
})
