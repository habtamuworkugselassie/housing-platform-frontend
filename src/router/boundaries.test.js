import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

/**
 * The boundary between the public site and the portals, checked on every test run.
 *
 * A page of the public site shows a signed-in admin or company user what it shows a visitor.
 * Buttons that manage a record (create, edit, review, "manage in admin") live in the admin portal
 * and the workspace only. The public detail views are reused inside the portals, where such a
 * button may appear, but then it must be guarded by `inPortal` (shared/composables/useInPortal).
 *
 * This reads the router, takes every page that is not a portal page, follows its components, and
 * fails on a template line that shows something by role, or links into a portal, without that guard.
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
  // No longer reachable: /dashboard redirects into the portals.
  'features/dashboard/views/DashboardView.vue': 'retired'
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
const INTO_PORTAL = /to="[^"]*['`(]\/(admin|seller\/|developer\/|workspace|submit-property|bids|construction\/|banking\/)/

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
  // Reached from the public site ("List your company"); from a portal it opens in the pop-up.
  '/register-company': 'public call to action',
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

  it('hides what a visitor does (enquire, order, bid, contact) from an admin reading a record', () => {
    // The views the portal pop-up shows to an admin.
    const views = ['features/market/views/MarketListingDetailView.vue', 'features/market/views/TenderDetailView.vue', 'features/property/views/PropertyDetailsView.vue', 'features/property/views/BuildingDetailsView.vue', 'features/marketplace/views/OrganizationDetailView.vue']
    const VISITOR = /<ListingEnquiryForm|data-testid="(order-now|request-quote|submit-bid)"|@click="showContactModal = true"|@click="toggleFavorite"/
    const found = []
    for (const f of views) {
      const source = read(f)
      const lines = source.slice(0, source.lastIndexOf('</template>')).split('\n')
      // The phone contact sheet is opened only by the contact buttons, which are themselves hidden.
      const inContactSheet = (i) => lines.slice(Math.max(0, i - 30), i).some((l) => /v-if="showContactModal"/.test(l))
      lines.forEach((line, i) => {
        if (!VISITOR.test(line) || inContactSheet(i)) return
        const around = lines.slice(Math.max(0, i - 12), i + 2).join(' ')
        if (!/adminView/.test(around)) found.push(`${f}:${i + 1}  ${line.trim().slice(0, 100)}`)
      })
    }
    expect(found, `Guard it with useAdminView():\n${found.join('\n')}`).toEqual([])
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
        const fileOrExternal = /mediaUrl\(|\.website|googleMaps|portfolioUrl|checkoutUrl|slipHref|agreementUrl|openstreetmap|item\.href|d\.url|downloadHref|https?:\/\//.test(tag)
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
        // A multi-line tag carries its v-if on a neighbouring line: look two lines either side.
        const around = template.split('\n').slice(Math.max(0, i - 2), i + 3).join(' ')
        if (leak && !/inPortal/.test(around)) leaks.push(`${f}:${i + 1}  ${line.trim().slice(0, 110)}`)
      })
    }
    // Role checks in the script (a computed that decides what shows) need the same guard.
    for (const f of [...seen].sort()) {
      if (ALLOWED[f]) continue
      const source = read(f)
      if (BY_ROLE.test(source) && !/useInPortal/.test(source)) leaks.push(`${f}: decides by role without useInPortal`)
    }
    expect(leaks, `Portal-only UI on a public page:\n${leaks.join('\n')}`).toEqual([])
  })
})
