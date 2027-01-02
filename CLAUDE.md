# Ethio Build Connect: frontend

Vue 3, Vite, Tailwind, vitest. Deployed to production on every merge to `main`.

One product in three repositories: this one, `housing-platform-backend` (server) and
`housing_platform_mobile` (app). Most features touch all three; the server goes first. Each has a
`CLAUDE.md`; read the one of every repository you change.

## Before building anything

These exist because work was built twice or built the wrong way. They come before speed.

1. **Look for it first.** The table below says where things are. If a request sounds like something
   in it ("messages", "translations", "reports"), open that screen before writing any. Say in two or
   three lines what exists and what is missing, then build only what is missing.
2. **Ask once when the request can be read two ways**, with the options and a recommendation, before
   writing code. Do not build one reading and rebuild it after a correction.
3. **No lists in code of what the server already knows** (fields, record types, languages,
   statuses the server can name). Read them from the server.
4. **Do the whole job in one pass:** server, website, app, tests, the Amharic, `docs/BOUNDARIES.md`.
   State what was not done or not verified in the last lines of the reply.
5. **A list of records in a portal is the shared table** (`shared/components/DataTable.vue`), whether
   it would have been a table or a list of cards. Do not write a `<table>`, a card list, a pager, a
   sort or a search box in a screen: give the table columns and rows. Long text goes in the row's
   `#expanded` slot. The last column is Actions; an Add button only where the list can be added to.
   One search box per list: a search or filter the server applies goes in the table's `#toolbar`
   with `:searchable="false"`. Public pages are not affected.
   If it lacks something, add it to the table so every screen gets it. `boundaries.test.js` fails on
   a hand-built table.
6. **Keep it short.** No restating the request, no narrating steps. Run the tests of what changed
   while working and the full suite once before pushing.

## Where things already are

| Need | Use this, do not write another |
|---|---|
| Which pages exist and their addresses | `src/router/index.js`, `router/publicPaths.js`; old addresses redirect in `nginx.conf` |
| Choosing a workspace role after a Google/Apple sign-in (onboarding) | `features/auth/views/OnboardingRoleView.vue` at `/workspace/onboarding`: a brand-new social account (`AuthResponse.newUser`) picks Buyer/Realtor/Banker/Supplier; a company role joins an approved company of the type or goes on to `/workspace/register-company`. Calls `authStore.chooseRole` → `POST /auth/choose-role` (`auth.api.ts`). The sign-in buttons emit `{ newUser }`; only a new account is routed here. Onboarding only: the server refuses it once the account holds a non-buyer role or a company. **Joining an existing company needs the company admin's approval** (see next row): the account is read-only until then; registering a new company is immediate read-write |
| Joining an existing company (pending approval, read-only) and a company admin approving it | `features/workspace/api/joinRequests.api.ts`. A user who joined an existing company is read-only until approved; `WorkspaceLayout.vue` shows a pending banner (`joinRequestsApi.mine`) with a withdraw button across the whole workspace. The company's own admin reviews requests at `/workspace/company/members` (`features/workspace/views/CompanyMembersView.vue`, the shared `DataTable` with approve/decline `RowActionForm` actions); the "Team members" entry is in `workspaceSections.js`. The admins are deep-linked there by a `COMPANY_JOIN_REQUEST` notification (the bell renders it with its `actionUrl`). The server (not the screen) decides who is a company admin and keeps a pending member read-only; a non-admin viewer sees a "only your company's admin" message (403). While pending, `features/workspace/pendingMembership.js` holds the request: `/workspace/company` shows the company with its edit controls disabled, every other workspace page shows its records without the buttons that change data (each page's `readOnly = membershipReadOnly`, which is also read-only for a company-linked account until the server has answered; `WorkspaceLayout` asks when a page opens and when the tab comes back into view, so an approval opens the workspace without a reload; a test that stubs `WorkspaceLayout` mocks `membershipReadOnly` to `ref(false)`; a form page shows its form with Save disabled; the menu drops entries marked `write: true` in `workspaceSections.js`). A new workspace page with a write button gates it the same way. The account's own profile stays editable. A withdraw calls `authStore.reloadAccount()` (the server made the account a buyer again) and opens onboarding. Platform admins: `/admin/join-requests` (`AdminJoinRequestsView`): every pending request, for a company with no admin; the Declined tab is for super admins |
| An account made to change its password after signing in | `features/auth/passwordChange.js`: the server says so at sign-in (`AuthResponse.passwordChangeRequired`, the shared starting password of a seeded company account); the router sends every signed-in page to the account's profile until `ProfilePasswordCard` saved a new one. The server enforces it (403 with `code: PASSWORD_CHANGE_REQUIRED` on everything but the account's own record and the password change); `client.ts` sets the same flag on that answer. The server decides which password is the starting one, never a list here |
| The workspace menu | `features/workspace/workspaceSections.js` (one source for sidebar, tiles and account menu) |
| A page inside the workspace / the admin portal | `WorkspaceLayout.vue` / `AdminLayout.vue`; a record opens as a pop-up through `router/portalDetail.js` |
| A pop-up, a confirmation | `shared/components/PopUp.vue`, `PopUpForm`, `shared/dialogs.js` |
| A table of records in a portal | `shared/components/DataTable.vue`, always: a row number, search, a filter for every column (the Filters button: the table reads the rows and gives a choice, a number range, a date range or words; `filter:` on a column only moves it to the toolbar), sort on every column, Export (Copy, CSV, Excel, Print; `exportValue` on a column whose cell is drawn by a slot, `export: false` for a picture; `shared/utils/tableExport.js`), "Showing 1 to 25 of 60 entries", numbered pages, rows per page, selection, an expandable row, a Columns button (the reader hides and reorders columns, and adds any other field the server sent with the rows: never list a record's fields in a screen for that; kept on the device), cards on a phone. `tone="plain"` in the workspace. A list the server pages is searched, filtered and sorted by it too: `useServerTable` (`shared/api/serverTable.js`) with `v-bind="table"` and `@query`; the server says what it can filter and sort by (`tableFields`) and the table offers that (`serverKey` on a column whose key is not the server's field). Never `:total-pages`. The row's buttons go in `cell-actions` and the table gives them their one format: mark the main one `btn-primary`, a removing one `btn-danger`, and write words, not icons. A table is read-only: nothing is typed or ticked in a cell; a row action that needs typing is `shared/components/RowActionForm.vue` (fields in a pop-up; a required field is marked * with `aria-required`, a required list starts at a disabled "Choose…", and a line says why Save waits; a number or date field refuses what the browser cannot read, values outside its `min`/`max` (a date's `max` is a day), and a fraction where `step` is 1, so a mistyped value is never sent as blank). A filter that is not a column is `extraFilters` on the table, never a box in the screen. Never a hand-built `<table>` |
| Text in Amharic | Write plain English; `$tr` / `tr()` translate it. Shipped Amharic is `src/i18n/auto/am.json` (sorted, two-space indent); older keyed text is `src/i18n/locales/`. A sentence with no Amharic is translated by AI when an admin opens Settings > Translations (`TranslationsPanel`, `translationsApi.translateMissing`); the app's Amharic is copied into `am.json` with `mobile-strings.json` so it is not sent |
| Typed content in Amharic (titles, descriptions) | The server does it: `shared/api/contentLanguage.js` asks on public pages only. Admin side: `ContentTranslationsPanel`, `ContentTranslationSettingsCard` under Settings > Translations |
| The Expo's dates | `shared/expoDates.js`: a setting a super admin edits (`AdminExpoDatesCard`, Settings > Expo), loaded with the display settings. Never write the date in a text: name it, `{{expo_dates}}`, and `$t` / `$tr` / `tr()` fill it; `fillExpo()` for any other text. The build reads the setting for static pages (`vite/expoDates.js`) |
| The opening screen (splash), the logo drawn | `shared/components/SplashScreen.vue`, `BrandLogoDraw.vue` (the logo's three bars traced and filled, then the name). The sponsors on it are the server's answer, `getSplashOrganizations` (Exclusive and Platinum/Premium): never choose levels here. Each sponsor's logo is drawn in after ours; all of it stands still for a reader who asked for less motion |
| The chat agent (Selam) | `shared/components/PublicSupportChat.vue`, mounted once in `App.vue` on public pages. Its words are `common.supportChat.*` in `src/i18n/locales/`. It posts to `/public/support/chat` with the page's language and `channel: 'web'`; what Selam knows and how she speaks is the server's (`publicsupport`). The app has the same agent with the same words |
| A construction project's team, tasks, milestones, issues and documents; my tasks | On the project page (`ConstructionProjectDetailsView`), which reads `projectWorkApi.choices` and passes it down (a failed read is said, not hidden; everything is read again when only the project in the address changes, as a notification for another project does): `features/construction/components/ProjectTasksPanel.vue` (the team, and the tasks in the shared table with one level of sub-tasks; a change emits `changed` and the page reads the phases again quietly, without the spinner, so the panel keeps its search and page, since the server moves a phase's % with its tasks), `ProjectMilestonesPanel`, `ProjectIssuesPanel`, `ProjectDocumentsPanel` (private files, opened with `openProtectedFile`). Helpers in `components/projectWork.ts`. Forms are `RowActionForm`, which has `select`, `date` and `file` fields for these. `/workspace/construction/my-tasks` (`MyTasksView`) is the signed-in person's tasks in every project. Statuses, types and roles come from the server and are shown with `recordStatusLabel`; so do each list's starting value (`choices.defaults`), the issue priorities, what counts as open (`open` on a task or an issue), whether a task can be started (`canStart`), a late phase (`overdue`) and a phase whose progress follows its tasks (`progressFromTasks`: no typed completion then); `overdue` is the server's. Each panel shows loading, empty and failed apart, and one list that fails does not hide the others. A document's new version is uploaded from its row (`versionOf`); Open keeps the file's name. Change orders offer Edit and Withdraw only where the server's `canEdit` is true; a site log entry is edited only by its author (`canEdit`) and never deleted. Read-only while a join request waits. The project page shows one part at a time in tabs (`?tab=`: overview, tasks, schedule, budget, log, milestones, issues, documents). `ProjectSchedulePanel` is a time line drawn from the phases, tasks and milestones (not a table: a picture of the schedule). `ProjectBudgetPanel` shows the server's `/budget` (revised by approved change orders; never computed here); `ProjectChangeOrdersPanel` offers Approve/Reject only when the server's `canDecide` is true and emits `changed` so the budget is read again. `ProjectDailyLogPanel` is the site log, one entry a day |
| A project's bill of quantities (BoQ) | `features/construction/views/ConstructionBoQView.vue` (`/workspace/construction/projects/:id/boq`): the editor writes each line's section, item number (blank: the server numbers it), kind and phase (kinds from `/choices`, phases from the project), wastage %, and its cost parts in `components/BoqLineDetails.vue` (with parts the server sets the unit price; `components/boqLines.ts` only previews it while typing), and overhead, profit and contingency % for the bill. The editor sends each kept line's `id` back, so its orders stay, and the bill's markup method. The list shows the server's `summary` (by kind, part of cost and phase, and each section's subtotal), each saved line's server total, who prepared and who approved it, and Approve only when the server's `canApprove` is true, asking first with what each phase's budget becomes (`approval-preview`) and sending the bill's `version`; a draft the reader cannot approve says why; an approved or replaced bill has no Edit or Delete. What is left to order is the server's `orderQuantity` (with wastage) less what was ordered. A bill may name the design it is measured from (a plan, drawing or model of the project, every version offered; which document types count is the server's `designDocumentTypes`); the list opens it with `openProtectedFile` and warns when the server says a newer version came after (`designDocumentLatest`). `ProjectDocumentsPanel` takes drawings (DWG, DXF, DWF) and models (IFC). Ordering from it is `BoqOrderSheet` |
| A private question to a company | `features/enquiry`: the public form, `EnquiryList` (a company's inbox and a sender's own list) |
| A company's Messages | `features/property/views/AgentMessagesView.vue`: enquiries tab, and conversations for real-estate accounts |
| Reviews | `shared/components/ReviewSection.vue` (public), `features/workspace/views/ReceivedReviewsView.vue` (the company's list) |
| What fails in the app on a phone | Settings > App: `features/admin/components/settings/AppDebugPanel.vue` (the switch, and the list of failures testing builds of the app sent while it was on). `adminApi.appDebug` / `setAppDebug` / `appFailures` |
| Verifying a property | Seller: `features/property/components/PropertyVerificationPanel.vue` (under the listing's documents); reviewers: `/admin/property-verifications` (`AdminPropertyVerificationsView`); `features/property/api/verification.api.ts`. The kinds of document come from the server with the case, never a list here |
| A company's own profile, every attribute | `features/exhibitor/views/ExhibitorPortalView.vue` (`/workspace/company`): the profile form holds every attribute a company has (registration numbers, map location, country, all links); `features/workspace/components/CompanyDocumentsPanel.vue` lists its four registration documents with their review and uploads a new one. The server sends a changed registration detail back to admin review; no screen decides that. Admin actions on a company go through `useAdminOrganizations`, which throws the server's refusal: never `useApi().execute` around a call that already returns the data |
| A company's TIN: writing it, asking to change it, documents from eTrade | `features/workspace/components/CompanyTinPanel.vue` (on `/workspace/company`), `features/workspace/api/companyTin.api.ts`; the admins' queue is `/admin/organization-tin-changes` (`AdminTinChangesView`). The server says whether a TIN is `locked`: never decide that here, and never a second TIN form |
| A company's registration by its TIN (eTrade) | `shared/components/EtradeCheck.vue` (`organization-id` for one of ours: admin screens only, it calls `/admin/etrade`; `tin` + `applicable` for a company's own form), `shared/api/etrade.ts`. Never another eTrade panel |
| The bell of a portal (notifications) | `shared/components/NotificationBell.vue`, in both portals: `waiting` lists what the portal counts as waiting (a label, a count, the page), then the account's notifications from the server (`shared/api/notifications.api.ts`); `within="/admin"` keeps an admin in the admin portal |
| Reporting content | `shared/components/ReportButton.vue`, `/admin/reports` |
| Fixed values in the reader's language (sponsor tier, property status) | `shared/publicLabels.js` |
| The browser tab's title | Nothing to write for a new page: it follows the page's `<h1>` in the reader's language (`router/pageTitle.js`). A page for search engines gets a written title in both languages in `router/routeSeo.js`; a record's page composes one with `useDynamicSeo`. Never `document.title =` in a screen |
| A date and time typed in a form, today's date | `shared/utils/deviceTime.js`: `toInput` / `fromInput` for a `datetime-local` box, `today()`, `day()` for a calendar day the server sends (`2026-12-22`, a due date: `new Date()` would read it as UTC and show the day before west of UTC). The server sends UTC (`...Z`); the page shows the reader's device time. Never cut a time out of the text (`slice(0, 16)`) or take today from `toISOString()` |
| Calling the server | `shared/api/client.ts`; one `*.api.ts` per feature |

Add a row when you add something another task could rebuild.

## Checks that are easy to get wrong

- Text in a script (a column's label, an error, `{{ a ? 'One' : 'Two' }}`) is translated when it reaches the page:
  the build lists it and `$trv` looks it up. A sentence with a value inside is not: write
  `trf('Delete the building "{{name}}"?', { name })`, never a template literal.
- `src/i18n/everySentence.test.js` fails when a sentence, a keyed text (`locales/`) or a page title
  (`router/routeSeo.js`) has no Amharic. Add the Amharic in the same change; do not weaken the test.
- After adding text, build and compare `dist/i18n/strings.json` with `src/i18n/auto/am.json`: nothing
  may be missing. Sentences in scripts are in that file too.
- In a test, a failed request is `mockRejectedValueOnce`, not `mockRejectedValue` (the second makes
  vitest fail the test with the rejection itself).
- A test that lists the workspace menu fails when an entry is added: update it, that is expected.
- The company's registered name is **Dream Team Trading PLC**.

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
