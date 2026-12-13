# Boundaries: public site, admin portal, workspace

These are the owner's rules for this frontend. They are not preferences: a change that breaks one is a
bug. `src/router/boundaries.test.js` checks the ones a test can check, on every test run.

## The three areas

| Area | Who | Addresses | Layout |
|---|---|---|---|
| Public site | visitors, signed in or not | `/`, `/properties`, `/marketplace`, `/organizations/:id`, `/live`, ... | public menu and footer |
| Admin portal | admins | `/admin`, `/admin/...` | `AdminLayout` |
| Workspace | companies, agents, buyers, banks | `/workspace`, `/seller/...`, `/developer/...`, `/my/...`, `/construction/...`, `/banking/...`, ... | `WorkspaceLayout` |

A route is a portal page when it is under `/admin` or has `requiresAuth: true` and `hideLayout: true`
(`portalOf` in `src/router/portalLinks.js`).

## Rules

1. **A public page shows a signed-in user what it shows a visitor.** No button that creates, edits,
   reviews or manages a record appears on a public page, even for an admin or the record's owner
   ("even if there is a security context"). Such buttons live in the portals only.
   - The detail views (property, building, listing, tender, organization) are reused inside the
     portals. A management button in one of them must be guarded with `useInPortal()`
     (`src/shared/composables/useInPortal.js`).
   - Allowed on public pages: the entrance to the account's portal in the top menu ("Admin" or
     "Dashboard"), the account menu, and what a visitor does to take part (contact, order, purchase,
     place a bid, write a review).
   - The reverse holds in the admin portal: an admin opening a record is reading it, not shopping.
     What a visitor does (enquire, request a quote, order, compare, bid, contact, favourite, write a
     review) is hidden there with `useAdminView()`. In the workspace those stay: companies and buyers
     do buy.
2. **Every signed-in page lives inside a portal**, never on the public layout. "Dashboard" is the admin
   portal for an admin and the workspace for everyone else (`accountHome`).
3. **An admin stays in the admin portal.** A page both sides read (an order, a purchase order, a loan
   application) wears `AdminLayout` for an admin and `WorkspaceLayout` for everyone else.
4. **Inside a portal, view, create, edit and delete open as a closeable pop-up** over the page the
   person is on. Never the public page, never a page that replaces the portal page, never a new tab.
   - Records and public forms: `src/router/portalDetail.js` and `PortalDetailPopUp.vue`. To make
     another page open this way, add it to `FRAME_OF` there; do not write a second mechanism.
   - Forms that belong to one list: `FormModalHost.vue`.
   - Anything else: `src/shared/components/PopUp.vue`.
   - Opened by its own address (typed, bookmarked), a page still works as a page.
5. **A failure is shown inside the pop-up it happened in**, and the pop-up stays open. Not in a banner
   on the page behind, not only in the console.
6. **No browser boxes.** `alert()`, `confirm()` and `prompt()` are replaced by `notify`,
   `confirmDialog` and `promptDialog` from `src/shared/dialogs.js`.
7. **Only files and other websites open in a new tab** (a licence, a slip, an agreement PDF, a company's
   own website, a map). The one way out of a portal to the public site is "View site" in its header.
8. **Pop-ups fit a phone.** Size a panel with `max-h-full` inside the fixed overlay, never with `vh`:
   on a phone `vh` counts the area under the browser's bars and pushes the close button off screen.
9. **Every admin setting is on the Settings page** (`/admin/settings`), grouped by the part of the
   platform it governs. Templates (for example the outreach emails) are settings. No setting is edited
   on the page of the feature it configures.
10. **The colour theme is not changed.**
11. **Reuse before building.** If the app already does something similar, use it.

## Before changing anything here

Research first, then change. Find every place the rule applies (run the scan, read the routes), say what
was found, and only then edit. Fixing the one screen that was reported, and leaving the same fault on
the others, is what these rules exist to prevent.

When a new case does not fit a rule, add it to the allow-list in `boundaries.test.js` with its reason,
so the exception is written down rather than silent.
