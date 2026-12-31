import { describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/utils/analytics', () => ({ trackPageView: vi.fn() }))

/**
 * The public site and the portals do not link into each other (docs/BOUNDARIES.md). Every link
 * written as an address on a page is resolved by the real router:
 *  - a public page links to no signed-in page, except where a visitor follows what they just did;
 *  - a portal page links to no public page, except one that opens as a pop-up over the portal
 *    (router/portalDetail.js) or the one way out ("View site", in the portal's header).
 */
const SRC = path.resolve(__dirname, '..')
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8')

/** A visitor following what they just did: their bid, their quote request, their purchase. */
const VISITOR_FOLLOW_UP = {
  'features/auth/views/RegisterView.vue': 'a brand-new account picks its workspace role next (/workspace/onboarding)',
  'features/auth/views/LoginView.vue': 'a brand-new social sign-in picks its workspace role next (/workspace/onboarding)',
  'features/market/views/TenderDetailView.vue': 'their bid on this tender',
  'features/market/components/QuoteRequestSheet.vue': 'the quote request just sent',
  'features/purchase/views/PurchaseOrderCreateView.vue': 'their order for this property',
  'features/market/views/ProductOrderCreateView.vue': 'the order just placed'
}

function children(file) {
  const dir = path.dirname(file)
  const out = []
  for (const m of read(file).matchAll(/(?:from|import\()\s*'(@\/[^']+\.vue|\.{1,2}\/[^']+\.vue)'/g)) {
    const t = m[1].startsWith('@/') ? m[1].slice(2) : path.normalize(path.join(dir, m[1]))
    if (fs.existsSync(path.join(SRC, t))) out.push(t)
  }
  return out
}

function closure(files) {
  const seen = new Set()
  const stack = [...files]
  while (stack.length) {
    const f = stack.pop()
    if (seen.has(f)) continue
    seen.add(f)
    stack.push(...children(f))
  }
  return seen
}

/** Addresses written on a page: to="/x", :to="`/x/${...}`", push('/x'), localized('/x'), href="/x". */
function links(file) {
  const out = []
  read(file).split('\n').forEach((line, i) => {
    if (/\bapi\b|apiClient|\.(get|post|put|delete|patch)[<(]|^\s*(\/\/|\*)/.test(line)) return
    for (const m of line.matchAll(/(?:to=|:to=|push\(|replace\(|to:\s*|href=|:href=|localized\()\s*["'`(]*\s*(?:localized\()?["'`](\/[a-z][^"'`$?#]*)/g)) out.push({ at: `${file}:${i + 1}`, path: m[1] })
  })
  return out
}

describe('public site and portals do not link into each other', () => {
  it('resolves every link on a page to its own side', async () => {
    setActivePinia(createPinia())
    const { default: router } = await import('./index.js')
    const frames = read('router/portalDetail.js').match(/const FRAME_OF = \{([\s\S]*?)\n\}/)[1].match(/^\s+(\w+):/gm).map((x) => x.trim().slice(0, -1))
    const isPortal = (r) => r.path === '/admin' || r.path.startsWith('/admin/') || r.path.startsWith('/workspace') || (r.meta?.requiresAuth && r.meta?.hideLayout)
    const pages = { public: new Set(), portal: new Set() }
    const src = read('router/index.js')
    for (const m of src.matchAll(/\{\s*path:\s*['`]([^'`]+)['`],(.*?)\n {2}\}/gs)) {
      const file = (m[2].match(/import\('@\/([^']+\.vue)'\)/) || [])[1]
      if (!file || /redirect/.test(m[2])) continue
      const meta = (m[2].match(/meta:\s*\{([^}]*)\}/) || [])[1] || ''
      const portal = /^\/(admin|workspace)(\/|$)/.test(m[1]) || (meta.includes('requiresAuth: true') && meta.includes('hideLayout: true'))
      pages[portal ? 'portal' : 'public'].add(file)
    }
    const shell = /NavBar|UserDropdown|Footer|WorkspaceLayout|WorkspaceNav|AdminLayout|PortalDetailPopUp/
    const wrong = []
    for (const side of ['public', 'portal']) {
      for (const f of closure(pages[side])) {
        if (shell.test(f)) continue
        // A component both sides show is judged by where it is: a portal page's part may link into the portal.
        if (side === 'public' && [...closure(pages.portal)].includes(f) && !pages.public.has(f) && ![...pages.public].some((p) => children(p).includes(f))) continue
        for (const l of links(f)) {
          let to
          try { to = router.resolve(l.path) } catch { continue }
          const leaf = to.matched.at(-1)
          if (!leaf) continue
          const target = { path: to.path, meta: { ...leaf.meta, ...(typeof leaf.redirect === 'string' ? router.resolve(leaf.redirect).meta : {}) } }
          if (typeof leaf.redirect === 'string') target.path = leaf.redirect
          const intoPortal = isPortal(target)
          if (side === 'public' && intoPortal && !VISITOR_FOLLOW_UP[f]) wrong.push(`${l.at}: public page links into a portal (${l.path})`)
          if (side === 'portal' && !intoPortal && !frames.includes(String(leaf.name || '')) && l.path !== '/' && !l.path.startsWith('/marketplace/listings/'))
            wrong.push(`${l.at}: portal page leaves for the public site (${l.path})`)
        }
      }
    }
    expect([...new Set(wrong)], [...new Set(wrong)].join('\n')).toEqual([])
  // Reads every page and loads the router: over 3 s alone, so the default 5 s fails under the full suite.
  }, 30_000)
})
