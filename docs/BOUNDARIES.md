# Boundaries: public site, admin portal, workspace

These are the owner's rules for this frontend. They are not preferences: a change that breaks one is a
bug. `src/router/boundaries.test.js` checks the ones a test can check, on every test run.

## The three areas

| Area | Who | Addresses | Layout |
|---|---|---|---|
| Public site | visitors, signed in or not | `/`, `/marketplace`, `/marketplace/properties`, `/marketplace/properties/:id`, `/marketplace/buildings/:id`, `/directory`, `/directory/<category>/<company-name>`, `/live`, ... (`src/shared/publicPaths.js`) | public menu and footer |
| Admin portal | admins | `/admin`, `/admin/...` | `AdminLayout` |
| Workspace | companies, agents, buyers, banks | `/workspace`, `/workspace/...` | `WorkspaceLayout` |

There is no page at `/properties`, `/properties/:id`, `/buildings/:id`, `/real-estate` or
`/organizations/:id` any more. Those addresses only forward: the first four are redirects, and
`/organizations/:id` looks the company up by its id and replaces itself with the company's own
address. Nothing links to them except a screen that knows a company only by its id.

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
   - Browsing what is on offer from the workspace (properties, products, services, tenders) uses the
     portals' own list (`BrowseRecords.vue`), whose rows open the record views. Not the public
     catalogue pages.
   - A public form is for the public. The admin does not open the public reservation or visitor
     registration form inside the portal: the button copies its link, to send to a sponsor or a
     visitor. The admin's own way to do the same thing is the admin form ("New reservation").
   - The only public pages a portal pop-up may show are the **action forms** listed in
     `SHARED_ACTION_FORMS` in `boundaries.test.js`, each with its reason: placing an order, starting a
     property purchase, registering a company, and an exhibitor's own reservation status. They are
     the single implementation of an action a signed-in buyer or company also takes (rule 12). A
     record or a list is never added to that list.
2. **Every signed-in page lives inside a portal**, never on the public layout. There is no dashboard
   page: `/dashboard` leads to the admin portal for an admin and to the workspace for everyone else
   (`accountHome`).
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
10. **Text is written in plain English in the page, and translated automatically.** The build sends
    every piece of text a person reads through `$tr` (`vite/autoTranslate.js`), so nothing can be
    left in English by mistake and nobody invents a key for a new sentence. The Amharic comes from
    what an admin typed in **Settings > Translations**, then from `src/i18n/auto/am.json`, then the
    English itself. A sentence with no Amharic yet is listed in that screen. Mark an element
    `data-no-translate` only when its text must stay as written (a code sample, a hidden field).
    The older `$t('key')` texts keep working as they are.
11. **The colour theme is not changed.**
12. **Reuse before building.** If the app already does something similar, use it.

## Keeping this file true

This file is the record of what the owner has decided. Whenever the owner states a rule, corrects a
decision, or approves an exception, **write it here in the same change**, and add the check to
`boundaries.test.js` when a test can check it. A rule that lives only in a conversation is forgotten
by the next one.

### Decisions, in the order they were made

| When | Decision |
|---|---|
| 2026-12-13 | View, edit and delete in the portals open as a closeable pop-up; never the public page, inside or outside the portal. |
| 2026-12-13 | Any link for create or edit opens a pop-up; a failure is handled in the pop-up itself. |
| 2026-12-13 | Every admin setting, templates included, is centralized on the Settings page, grouped by module. |
| 2026-12-13 | Management buttons (for example "Create Property Credit") live in the portals only; the public pages hide them even from a signed-in admin or owner. |
| 2026-12-13 | "Go Live" is not in the public menu. |
| 2026-12-13 | Forms that sat inline in a page open in a pop-up. |
| 2026-12-13 | An admin does not see a visitor's enquiry, quote, order, bid or contact form on a record. |
| 2026-12-13 | The public site and the portals share no record screen: the portals have their own record views and browse lists. |
| 2026-12-13 | Text stays in English on the Amharic site only when nobody translated it yet, never because it was written into a page: all page text is translatable automatically, and missing Amharic is filled in under Settings > Translations. |
| 2026-12-13 | "Place purchase order" as a signed-in company, bank or admin account shows "This account cannot place purchase orders"; that is the intended behaviour (a change to offer a buyer account there was reverted at the owner's request). |
| 2026-12-14 | "Continue with Google" is on the Login and Register pages (and the purchase account step). A first Google sign-in creates a buyer account; a company registers its company afterwards. The same Google web client id serves the website, the backend and the mobile app. |
| 2026-12-14 | The Google button always reads "Continue with Google" (`GoogleButton.vue`, the one button for every sign-in place). Google's own button is not shown, because after sign-out it reads "Continue as <name>" and looks like a signed-in session. Signing out of the site does not sign anyone out of Google. |
| 2026-12-14 | The mobile app is translated the same way as the site: plain English in the code, looked up by sentence, Amharic from what an admin saves under Settings > Translations (the app reads `/public/translations/am`). The app's sentences are listed there beside the site's (`public/i18n/mobile-strings.json`, made by the app's `tool/extract_strings.py`). |
| 2026-12-13 | Research before changing; do not fix only the screen that was reported; do not miss the other places a rule applies. |
| 2026-12-15 | A property can have a 360° tour: panorama scenes the property's company uploads (one per room, 2:1 photos), and/or a link to a tour on a known 360° website. Only https links to these hosts (or their subdomains) are accepted and framed: kuula.co, matterport.com, my.matterport.com, momento360.com, cloudpano.com, app.cloudpano.com, theasys.io, www.theasys.io, panoee.com, tourmkr.com, youtube.com, www.youtube.com, youtu.be (`features/property/tour/tourHosts.js`, the same list the backend checks). The company (and an admin) edits the tour in the property's edit pop-up; the public property page shows it in a "360° virtual tour" section (`#virtual-tour`) only when there is one; property cards carry a "360° tour" badge. The panorama viewer's code loads only when a visitor starts a tour. |
| 2026-12-15 | `/marketplace/properties/:id/tour` (then `/properties/:id/tour`) is a public page: the property's tour alone, full screen, without the site's menu and footer, for sharing and for the mobile app's in-app browser. Like the property page, it is the same for every visitor and has no management buttons; it is not indexed. |
| 2026-12-15 | A buyer paying by bank transfer says whose account the money went to. It is taken as sent to the seller unless they say it went to Ethio Build Connect, and the form shows that account. A transfer sent to the platform is confirmed by the platform, not the seller. |
| 2026-12-15 | Sellers are paid out from the ledger screen ("Payouts to sellers"): the amount owed is read from the ledger, and a payout is approved by a second person. A seller sees their own money at `/seller/payouts`. |

## Before changing anything here

Research first, then change. Find every place the rule applies (run the scan, read the routes), say what
was found, and only then edit. Fixing the one screen that was reported, and leaving the same fault on
the others, is what these rules exist to prevent.

When a new case does not fit a rule, add it to the allow-list in `boundaries.test.js` with its reason,
so the exception is written down rather than silent.
| 2026-12-15 | An admin, and the owning company's realtor users, can delete a property (admin portal Properties, workspace Properties). Its pictures, documents, 360° tour and reviews go with it. A property with purchase orders is not deleted (the orders are the buyers' records): the message says to set it to Withdrawn instead. Deleting a building deletes all its properties too; if one of them has purchase orders, nothing is deleted. |
| 2026-12-15 | A building has its own photos and videos, like a property. The owning company (and an admin) adds and removes them in the building's edit pop-up (admin portal Buildings, workspace Buildings) and in the app's building form; after a building is added the pop-up stays open on it for its photos. The first photo shows on the building's cards and at the top of its public page, with the others in a gallery. |
| 2026-12-15 | A building has a 360° tour like a property's: 360° photos (one per space) and/or a link to a tour on a known 360° website, with the same checks and hosts. The building's company (and an admin) edits it in the building's edit pop-up and in the app's building form; the public building page shows it in a "360° virtual tour" section when there is one, and `/buildings/:id/tour` is its full-screen public page (same rules as `/properties/:id/tour`). |
| 2026-12-15 | A photo or video opened large is shown by the shared viewer (`shared/components/MediaViewer.vue`; in the app `core/widgets/photo_viewer.dart`): full screen, above everything on the page (site header, sticky bars, chat button, portal pop-ups; below the confirm dialogs), with a close button that is always visible; Esc, the arrow keys and a swipe work. Never a new tab, and no page keeps its own copy of a viewer. |
| 2026-12-16 | Admins and super admins manage construction projects in the admin portal: every company's projects are listed (with company, budget and progress), and an admin can view, edit (details and status) and delete any of them, each in a pop-up. A list that fails to load says so on the page; an empty one says there are none yet. |
| 2026-12-17 | Public addresses (`src/shared/publicPaths.js`; the backend's `PublicPaths` says the same): a company is under the directory, by its category and its name, `/directory/<category>/<company-name>` (e.g. `/directory/developers/merit-properties-plc`); properties and buildings are on the marketplace: the list is `/marketplace/properties` (all developers' properties and buildings; `?developer=<company-name>` shows one), a record is `/marketplace/properties/<id>` or `/marketplace/buildings/<id>`, its tour adds `/tour`. A company page shows its properties with "View all" to the marketplace list. The old addresses redirect permanently (301): `/organizations/<id>`, `/properties/<id>`, `/buildings/<id>`, `/real-estate`, `/properties`, `/marketplace/real-estate`. `/real-estate` goes to the marketplace list, not to the developers directory. Links are built with `publicPaths.js`, never written by hand. |
| 2026-12-17 | Retired as redundant, each with a permanent redirect: `/exhibition` (a copy of the home page) to `/`, `/register-interest` (a copy of the home page's Register form) to `/#register`, `/exhibitors` (companies the directory already lists) to `/directory`; the static `ethio-real-estate-marketplace.html` is deleted (its address goes to `/marketplace/properties`). Portal pages live under their portal: the admin's marketplace screen is `/admin/marketplace` (was `/admin/market`), a company's buildings are `/workspace/buildings` and an admin's `/admin/buildings` (`/buildings` sends each to their own). Buildings are listed with properties wherever properties are browsed: `/marketplace/properties`, its crawler page, and the portals' browse pop-up. |
| 2026-12-17 | A company's and a buyer's marketplace pages are in the workspace: `/workspace/marketplace/listings`, `/quotes`, `/orders`, `/payouts` (the company's) and `/workspace/marketplace/my-orders`, `/my-quotes` (the buyer's); the admin's are `/admin/marketplace`, `/admin/marketplace/listings/<id>`, `/admin/marketplace/orders/<id>`. The old `/seller/...`, `/my/...` and `/admin/market/...` addresses redirect, so emails and notifications sent before still open. `/marketplace` stays the public marketplace front page (tiles for properties, products, services and tenders). Exception (boundaries.test.js allow-list): after sending a quote request, the public request form links to that request in the sender's workspace. |
| 2026-12-17 | Every signed-in page is under its portal's address (`/admin/...` or `/workspace/...`; `boundaries.test.js` checks it). Workspace addresses follow its menu groups: `/workspace/properties` (and `/new`, `/purchase-orders`), `/workspace/buildings`, `/workspace/agents/new`, `/workspace/messages`, `/workspace/marketplace/...`, `/workspace/my-tenders`, `/workspace/bids`, `/workspace/construction/...`, `/workspace/supply`, `/workspace/banking/...`, `/workspace/purchases`, `/workspace/loans`, `/workspace/company`, `/workspace/profile`, `/workspace/register-agent`. The old addresses (`/submit-property`, `/create-agent`, `/agent/messages`, `/seller/...`, `/developer/tenders`, `/bids`, `/construction/...`, `/supplier/dashboard`, `/banking/...`, `/purchase-orders`, `/loan-applications`, `/exhibitor`, `/profile`, `/register-agent`) redirect, so emails and notifications sent before still open. One exception: `/register-company` keeps its address, as the way in for a new company that public pages link to ("List your company"), like `/login` and `/register`. The property purchase form is `/marketplace/properties/<id>/purchase`. |
| 2026-12-17 | "Register your company" (`/register-company`) is for every kind of company, not only real estate: the person chooses the company type, among the ones their account can manage (a realtor: real estate; a banker: a bank; a supplier account: supplier, contractor, consultant/architect, insurer, media, finishing trades, which share that portal). The backend makes the person who registers the company its primary contact by the same rule (`OrganizationRoles`). A buyer account is told it cannot register a company. Exception (boundaries.test.js allow-list): the form reads the account's roles to offer those types. |
| 2026-12-17 | Public and portal sides do not link into each other; `separation.test.js` resolves every address written on a page through the router and fails otherwise. A public page links to no signed-in page, except a visitor following what they just did (their bid, the quote request or order just sent, their property order). A portal page links to no public page except one that opens as a pop-up over it (`portalDetail.js`) and "View site". |
| 2026-12-17 | Registering a company happens in the workspace only (`/workspace/register-company`, in the workspace frame). The public sign-up (`/register`) creates the account: a company account joins a company already on the platform, or goes on to register a new one in the workspace; sign-up no longer has its own company form. "List your company" and "Register to sell" lead to `/register`; the old `/register-company` sends a visitor to `/register` and a signed-in person to the workspace. |
| 2026-12-17 | An admin stays in the admin portal: a `/workspace/...` address opens its admin twin (`/admin/profile`, `/admin/purchase-orders/<id>`, `/admin/loans/<id>`, `/admin/marketplace/...`, `/admin/buildings`...) or `/admin`. The admin's profile is `/admin/profile`. |
| 2026-12-17 | A company reserves its expo package from its workspace in a pop-up (the public reservation form, shown without its page header). An admin still does not open that form in the admin portal: the button copies its link. The public directory's "Become a sponsor" opens `/reserve` (it pointed at the admin's sponsorship screen). |
| 2026-12-19 | In the admin menu, **Refunds and disputes is under Finance**, after the Ledger: it is money owed back to buyers, not marketplace moderation. Seed data, a tool and not a marketplace record, is under System. `boundaries.test.js` checks where the money screens are listed. |
| 2026-12-19 | Sending refunds is finance work: a **finance admin** opens Refunds and disputes too (route meta `financeToo`), sees what is owed and records it as sent; deciding a dispute and reading the order stay with platform admins. A finance admin's profile is `/admin/profile`. |
| 2026-12-19 | **One report form and one queue.** Anything a visitor can report (a broadcast or replay, a property, a building, a product, a tender, a company, a review) uses `shared/components/ReportButton.vue` and arrives in Reported content, which is under Media with the other moderation queues. A reported broadcast is taken down from that screen while resolving; a replay can also be removed from Live broadcasts. |
| 2026-12-19 | **What people type is translated too.** Titles, descriptions and addresses are stored in English and shown in Amharic on the public pages and in the apps: the server keeps a machine translation beside the English and returns it when a read carries `X-Content-Language: am` (`shared/api/contentLanguage.js`). **Only a public page asks, and only when it reads**: the admin portal and the workspace never do, so a form shows and saves the stored English. **Nothing about it is fixed in code**: the languages, which fields of which records are translated (read from the entities, one switch per record type such as `Property.title`; a new entity or field is listed by itself, and all start switched off) and when the machine is asked (on save, and while a page loads) are set under Settings > Translations, where an admin also corrects a translation. What people write to each other (enquiries, messages, orders, bids) is never translated. |
| 2026-12-19 | **Enquiries and reviews are in the workspace.** An enquiry is a private question to a company; a review is a public rating. The company reads and answers its enquiries under **Messages** (`/workspace/messages`, every kind of company; the conversations tab is for real-estate accounts) and reads its reviews under **Reviews** (`/workspace/reviews`). It cannot delete a review: it reports one like anyone else. A signed-in sender finds what they asked under **My enquiries**; an enquiry still needs no account. A review always carries the signed-in account that wrote it. |
| 2026-12-20 | **Translation needs no button, names are written in Amharic, and a language change reloads the records.** What a visitor reads on a public page is translated by itself, with no field to switch on. Company, bank, building and brand names are written in Amharic letters. An email address, a link, a phone number and a template placeholder are never translated. Changing language on a public page reads its records again in that language (`App.vue` keys the page by it); a portal page is not reloaded. |
| 2026-12-20 | **One table for every list in the portals.** A list of records in the admin portal or the workspace is drawn by `shared/components/DataTable.vue`, never by a table written into the screen: every list then searches, filters, sorts on each column and pages the same way, and becomes cards on a phone. The reader chooses which columns show and in what order (the Columns button); the Actions column always stays. What the table lacks is added to the table. A list loaded whole is worked in the browser; a long one is paged, sorted and filtered by the server (`server`, `shared/api/pageQuery.js`). A table that is not a list of records (a form the user types into, a comparison, the text of a policy) is named in the allow-list of `boundaries.test.js` with its reason. |
| 2026-12-20 | **Every list of records in a portal is the shared table, cards included.** Lists that were drawn as cards (orders, quotes, enquiries, reviews, loans, construction, refunds, translations) are tables too: long text opens in the row, Actions is the last column, and a list has an Add button only where records can be added. A portal page with no list of records (a dashboard, a form, one record, a chat) is named in `boundaries.test.js` with what it is. Public pages keep their cards. |
| 2026-12-21 | **One search box for a list.** A table has its own search. A search or filter the server applies sits inside the table's toolbar, and the table's own search is then switched off: never a search box above a table and another inside it. `boundaries.test.js` checks it. |
| 2026-12-21 | **Every field of a record can be a column.** Under a table's Columns button the reader finds the screen's columns and every other field the server sent with the rows (one level into a record inside the record), switched off until ticked. The table reads the fields from the rows; no screen lists them, so a field added on the server appears by itself. Passwords, tokens and other secrets are never offered. |
| 2026-12-21 | **A tender with no bids is not "under evaluation".** When a tender's deadline passes with no bid, its status reads "Closed, no bids" everywhere, and its owner can reopen it for bids with a new deadline (Workspace > My tenders). A tender whose bids were opened and read cannot take new bids: it is cancelled and posted again. Only the owner reopens; an admin does not. |
| 2026-12-21 | **Who is invited to a tender, and sample tenders send no email.** An approved company of a kind the tender takes, verified to the level it asks, is invited, with or without a marketplace listing; a company can switch invitations off or name the only categories it wants. Open tenders are matched again every few minutes, so a company approved later is still invited. A sample tender ("Add sample data") never sends an email: the companies it reaches are real. |
| 2026-12-21 | **After an action, the page shows what is true now.** When something is saved, approved, removed or sent in a portal, everything on the page the action can change is shown fresh without a reload: the row, the counts on tabs and in the menu, the totals, the page (the one before it when the last row of the last page left). A failure is said on the page or in the pop-up, never only in the console. A new screen follows this; a fault of this kind found in one screen is looked for in all of them. |
| 2026-12-22 | **The Expo's dates are a setting, not text.** A super admin sets the first and last day under Admin > Settings > Expo; the website, the app, the emails, the outreach texts and the visitor reminders write the date from it, in both calendars and both languages. No page writes the date: a text names it with a placeholder (`{{expo_dates}}`, `{{expo_ethiopian_dates_am}}`...; `shared/expoDates.js`, the server's `ExpoDates`) and every `$t`, `$tr` and `tr()` text is filled by itself. Pages written when the site is built (`index.html`, the prerendered pages, `llms.txt`) take the setting as it is at that build. Brochures and other documents are not changed by it. `expoDates.test.js` fails on a date typed into a text. |
| 2026-12-22 | **A sentence of the site with no Amharic is translated by AI by itself**, with the same service and checks as typed content: Settings > Translations sends the missing ones when it is opened and lists them as written by AI. What an admin typed is never replaced, and a sentence the app or the site already ships in Amharic is not sent. The list of typed content is searched and paged by the server on the whole table, and "Not translated" shows everything still waiting or failed. |
| 2026-12-22 | **Nothing on the site stays in English for an Amharic reader, and nobody has to point at it.** The privacy, terms and cookie pages, the market guide, every page title, and the labels and messages written in scripts (a table's columns, a tab, an error, a confirmation) are in Amharic. The build lists script text as it lists page text (`vite/autoTranslate.js`: `$trv` for a value from the script, `trf('Delete {{name}}?', { name })` for a sentence with a value inside). An Amharic address that redirects stays in Amharic. `src/i18n/everySentence.test.js` fails when a sentence, a keyed text or a page title has no Amharic: add it in the same change. Typed content (a company's own words) is the server's work, as before. |
| 2026-12-22 | **An address of the server that asks for sign-in is never opened for the public site.** What a public page needs is read from its own address under `/api/v1/public` (a company by the name in its address: `/public/organizations/by-slug/{slug}`); the portal keeps the signed-in one. A visitor's company page had been told to sign in because the page asked the signed-in address. |
| 2026-12-22 | **Every time is shown on the reader's own device clock.** The server keeps and sends every moment in UTC, marked as such; the website shows it with `new Date(value)` and never cuts the text. A date-and-time box is filled with `toInput()` and sent with `fromInput()`, today is `today()` (`shared/utils/deviceTime.js`). An email, a PDF or a text message cannot know the reader's device and is written in Addis Ababa time. |
| 2026-12-22 | **Every page's browser tab title is in the reader's language.** A page offered to search engines has a written title in both languages (`router/routeSeo.js`). Every other page (an order form, a portal screen) takes its title from its own heading (`router/pageTitle.js`), so no page falls back to an English sentence and a new page needs no entry. A page that composes a title from a record goes through `useDynamicSeo`, which writes the site's name as the language does; no screen sets `document.title` itself. |
| 2026-12-23 | **The app's debugging is switched on and off in the admin portal, and is never in a production build of the app.** Settings > App has the switch and the list of what phones reported (`AppDebugPanel`). While it is on, testing builds of the app send what failed on the phone in batches; off, the server keeps nothing. A report holds the address asked and the answer, the app version and the phone system, never what a person typed. Reports are removed after two weeks. |
| 2026-12-23 | **The opening screen draws the logo, then the logos of the Exclusive and Platinum (Premium) sponsors only.** The server names those sponsors (`/sponsorships/splash-organizations`); the website and the app do not choose levels. Nothing moves for a reader who asked for less motion. |
| 2026-12-25 | **Every table in the portals is a full data table, the same everywhere** (the owner's reference: the DataTables of `am-central`). The shared table gives each list, with nothing written in the screen: a row number, search, sort on every column, **a filter for every column** under Filters (a choice when the rows hold a few values, a range for numbers and for dates, words otherwise; a column the screen gave a filter keeps it in the toolbar), Export (Copy, CSV, Excel, Print) of the rows the reader narrowed to with the columns shown, "Showing 1 to 25 of 60 entries (filtered from 137 entries)", rows per page, and numbered pages with First and Last. A screen does not switch the numbers or Export off, and writes no export, filter or pager of its own. |
