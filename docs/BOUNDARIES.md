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

1. **The public site and the portals share no record screen.** A public page is built for a visitor
   and nothing else: nothing on it depends on who is signed in, and no button that creates, edits,
   reviews or manages a record appears there, even for an admin or the record's owner ("even if
   there is a security context").
   - A portal shows a property, building, listing, tender or organization with its **own record
     view** (`src/features/portal/records/`): the record's facts and what that portal can do with
     it. It never renders the public page, in a pop-up or otherwise.
   - In the admin portal a record is read and managed, not shopped: no enquiry, quote, order, bid,
     contact or review form. In the workspace a company or buyer may order, ask for a quote or bid
     from the record view; a seller edits its own record there.
   - Allowed on public pages: the entrance to the account's portal in the top menu ("Admin" or
     "Dashboard"), the account menu, and what a visitor does to take part (contact, order, purchase,
     place a bid, write a review). These are the same for everyone.
   - Still shared, and listed as such in `boundaries.test.js`: the public forms a portal opens in the
     pop-up (reserve a package, register a visitor, register a company, place an order, start a
     purchase) and the browse lists (properties, marketplace, tenders).
2. **Every signed-in page lives inside a portal**, never on the public layout. "Dashboard" is the admin
   portal for an admin and the workspace for everyone else (`accountHome`).
3. **An admin stays in the admin portal.** A page both sides read (an order, a purchase order, a loan
   application) wears `AdminLayout` for an admin and `WorkspaceLayout` for everyone else.
4. **Inside a portal, view, create, edit and delete open as a closeable pop-up** over the page the
   person is on. Never the public page, never a page that replaces the portal page, never a new tab.
   - Records and forms: `src/router/portalDetail.js` and `PortalDetailPopUp.vue`. A new kind of
     record gets a view in `src/features/portal/records/` and an entry in `FRAME_OF`; do not write a
     second mechanism, and do not point a record at a public page.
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
