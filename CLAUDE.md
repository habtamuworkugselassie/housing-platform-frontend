# Ethio Build Connect: frontend

Vue 3, Vite, Tailwind, vitest. Deployed to production on every merge to `main`.

## Read first: docs/BOUNDARIES.md

The owner's rules for the public site, the admin portal and the workspace. In short:

- **The public site and the portals share no record screen.** A public page is for a visitor only:
  nothing on it depends on who is signed in, and it has **no management buttons**, even for an admin
  or the owner. A portal shows a record, and browses records, with its own views in
  `src/features/portal/records/`, never the public page. A public form is for the public: the admin
  copies its link and does not open it in the portal.
- In the admin portal a record is read and managed, not shopped: **no enquiry, quote, order, bid,
  contact or review form for an admin**.
- Every signed-in page is inside a portal. An admin stays in the admin portal.
- Inside a portal, **view, create, edit and delete open as a closeable pop-up** (`router/portalDetail.js`,
  `FormModalHost.vue`, `PopUp.vue`). Never the public page, never a new tab.
- A failure is shown **inside the pop-up** it happened in. No `alert`, `confirm` or `prompt`: use
  `shared/dialogs.js`.
- Every admin setting, templates included, is on `/admin/settings`.
- **Write page text in plain English; it is translated automatically** (`vite/autoTranslate.js`,
  `$tr`). Do not invent a key for a new sentence. Missing Amharic is filled in by an admin under
  Settings > Translations.
- The colour theme is not changed. Reuse what exists before building.

`src/router/boundaries.test.js` enforces these. If it fails, fix the code, not the test; a real exception
goes in its allow-list with a reason.

## Money and the ledger

The ledger screen is `src/features/ledger/` at `/admin/ledger`, open to super admins and finance admins
only (`canSeeFinance` in `accountHome.js`; a plain admin has no access). It only reads what the backend
recorded: money is never entered or corrected in a screen directly, it goes through a finance entry that
a second person approves. A record that money was paid for links to its ledger with `moneyAction`. A
buyer reporting a bank transfer chooses its destination with `TransferRecipientPicker` (the seller by
default); a seller's own money is at `/workspace/marketplace/payouts`. The
accounts and entry types are in the backend's `docs/LEDGER.md`.

## How to work here

- **Keep `docs/BOUNDARIES.md` true.** When the owner states a rule, corrects a decision or approves an
  exception, write it there in the same change (its "Decisions" table), and add a check to
  `boundaries.test.js` when a test can check it.
- **Research before changing.** Find every place a rule or a fault applies and report it before editing.
  Do not fix only the screen that was reported.
- Run `npx vitest run` and `npm run build` before pushing.
- Amharic text written by anyone who is not a native reader is flagged for one in the PR.
- Do not open a pull request unless asked, and never merge one: the owner merges.
- Releases: see `docs/RELEASING.md` (a merge is a patch release unless the PR carries `release:minor` or
  `release:major`).
