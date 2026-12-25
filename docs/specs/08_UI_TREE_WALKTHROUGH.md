# Tennis Suite — Production UI Tree Walkthrough (Red → Green → Refactor)

> Branch: `audit/leaf-nodes`  
> Harness: Live Next.js dev server (`http://localhost:3000`) + Playwright (`channel: 'chrome'`) + Docker Postgres (`localhost:5435`, seeded with `purely-doubles-inaugural`)  
> Scope: **69 Production UI pages** (Branches A → D). Sandbox (Branch E, dev-only) excluded per walkthrough scope.

## Status Legend
- `Pending` — not yet visited
- `RED` — failing Playwright spec or live browser bug found
- `GREEN` — passing Playwright spec + verified clean in live browser
- `REFACTOR` — cleaned up and re-verified GREEN

---

## Branch A — Public & Marketing (18 pages)

| # | Branch | Route | Source File | Status | E2E Spec | Notes |
|---:|---|---|---|---|---|---|
| 1 | A | `/` | `src/app/(marketing)/page.tsx` | REFACTOR | `e2e/01-entry-landing.spec.ts` | RED → GREEN → REFACTOR (4/4 Playwright pass). Fixed `prisma/seed.ts` (`EARLY`, `Nairobi Club`, `$5,000`), added `View Details` fallback on closed cards in `page.tsx`, fixed navbar backdrop/gaps, `.stepsGrid` gap, `.statsGrid` equal-height row, `.footerBrand` gap, and mobile `.brand` nowrap in `landing.module.css`. Follow-up: add mobile hamburger drawer for hidden nav links at `<900px`. |
| 2 | A | `/features` | `src/app/(marketing)/(public)/features/page.tsx` | REFACTOR | `e2e/02-public-info-pages.spec.ts` | Added `<MarketingFooter />` and full-width `flex: 1` section. |
| 3 | A | `/pricing` | `src/app/(marketing)/(public)/pricing/page.tsx` | REFACTOR | `e2e/02-public-info-pages.spec.ts` | Added `<MarketingFooter />` and aligned Player/Organizer CTA buttons on the same baseline (`flex` column + `marginTop: auto`). |
| 4 | A | `/about` | `src/app/(marketing)/about/page.tsx` | GREEN | `e2e/02-public-info-pages.spec.ts` | Verified HTTP `200`, zero errors, `Join the Revolution` → `/host-onboarding`, full navbar & footer (fixed via Node 1 `.footerBrand` + Node 2–8 `.navbar` `0.98` opacity). |
| 5 | A | `/contact` | `src/app/(marketing)/contact/page.tsx` | REFACTOR | `e2e/02-public-info-pages.spec.ts` | RED → GREEN → REFACTOR: linked `<label htmlFor>` to inputs, displays server error banner cleanly without console spam, hardened `src/lib/rate-limit.ts` with `MemoryLimiter` fallback on Upstash `ENOTFOUND`. Env note: local `.env` `MAIL_CLIENT_ID` returns `403 Unknown client_id.` from `tms-mail.tmsavannah.com` (route stays fail-closed `502`). |
| 6 | A | `/leaderboards` | `src/app/(marketing)/(public)/leaderboards/page.tsx` | REFACTOR | `e2e/02-public-info-pages.spec.ts` | RED → GREEN → REFACTOR: fixed dead-end route by adding `<MarketingNavbar />` (with `120px` top offset) + `<MarketingFooter />`, removed unused `Badge` import; verified 8 seeded players with XP/Level. |
| 7 | A | `/privacy` | `src/app/(marketing)/(public)/privacy/page.tsx` | REFACTOR | `e2e/02-public-info-pages.spec.ts` | Replaced minimal 2-link navbar with `<MarketingNavbar />` + added `<MarketingFooter />`. |
| 8 | A | `/terms` | `src/app/(marketing)/(public)/terms/page.tsx` | REFACTOR | `e2e/02-public-info-pages.spec.ts` | Replaced minimal 2-link navbar with `<MarketingNavbar />` + added `<MarketingFooter />`. |
| 9 | A | `/tournaments` | `src/app/(marketing)/(public)/tournaments/page.tsx` | REFACTOR | `e2e/03-tournaments-and-checkout.spec.ts` | RED → GREEN: added `<MarketingFooter />`; directory card, Register & Watch Live links verified live. |
| 10 | A | `/tournaments/[id]/profile` | `src/app/(marketing)/(public)/tournaments/[id]/profile/page.tsx` | REFACTOR | `e2e/03-tournaments-and-checkout.spec.ts` | RED → GREEN: added `<MarketingFooter />` + tightened 4 info tiles (`minmax(170px, 1fr)`) so they fit 1 row on desktop. |
| 11 | A | `/tournaments/[id]/register` | `src/app/(marketing)/(public)/tournaments/[id]/register/page.tsx` | REFACTOR | `e2e/03-tournaments-and-checkout.spec.ts` | Fixed clipped `Email Address` input (`minmax(0, 1fr)`, `min-width: 0`, `width: 100%`, `maxWidth: 1040px`) + added `<MarketingFooter />`; live `409` anti-takeover block & stubbed checkout redirect pass. |
| 12 | A | `/tournaments/[id]/apply` | `src/app/(marketing)/(public)/tournaments/[id]/apply/page.tsx` | REFACTOR | `e2e/03-tournaments-and-checkout.spec.ts` | Added `← Return Home` link; live `401` → URL-encoded `/login?redirect=...` verified. |
| 13 | A | `/tournaments/[id]/staff/apply` | `src/app/(marketing)/(public)/tournaments/[id]/staff/apply/page.tsx` | REFACTOR | `e2e/03-tournaments-and-checkout.spec.ts` | Added `<MarketingFooter />`; form & submission confirmation verified. |
| 14 | A | `/live/[id]` | `src/app/(marketing)/(public)/live/[id]/page.tsx` | REFACTOR | `e2e/03-tournaments-and-checkout.spec.ts` | RED → GREEN: derived `tStatus` from actual Prisma fields (`isActive`/`isArchived`/`lifecyclePhase`) instead of non-existent `tournament.status`; added `120px` header offset & `<MarketingFooter />`. Now renders `LIVE BROADCAST` tabs + seeded matches! |
| 15 | A | `/checkout` | `src/app/(marketing)/(public)/checkout/page.tsx` | REFACTOR | `e2e/03-tournaments-and-checkout.spec.ts` | Made `Pay with M-Pesa` button full-width + added `Cancel and return to tournament` link; missing-param redirect & STK Push → `Payment Successful!` pass. |
| 16 | A | `/login` | `src/app/(marketing)/(public)/login/page.tsx` | REFACTOR | `e2e/04-auth-and-app-gate.spec.ts` | RED → GREEN: normalized email to lowercase in `src/app/api/auth/login/route.ts` (fixes `Ref@...` 401), wrapped logo in `<Link href="/">`, added `<MarketingFooter />`; invalid `401`, safe `?redirect=`, and open-redirect block pass. |
| 17 | A | `/register` | `src/app/(marketing)/(public)/register/page.tsx` | REFACTOR | `e2e/04-auth-and-app-gate.spec.ts` | Added minimal top navbar with `<Link href="/">` and `<MarketingFooter />`; 8-char password check + Step 2 advance pass. |
| 18 | A | `/host-onboarding` | `src/app/(marketing)/(public)/host-onboarding/page.tsx` | REFACTOR | `e2e/04-auth-and-app-gate.spec.ts` | Wrapped logo in `<Link href="/">` + added `<MarketingFooter />`; wizard → `/app` redirect passes. |

## Branch B — Auth Gate & Sorting Hat (6 pages)

| # | Branch | Route | Source File | Status | E2E Spec | Notes |
|---:|---|---|---|---|---|---|
| 19 | B | `/app` | `src/app/app/page.tsx` | GREEN | `e2e/04-auth-and-app-gate.spec.ts` | Unauth redirects to `/login?error=unauthorized`; all 5 seeded roles route to canonical dashboards after adding 60s Redis circuit-breaker cooldown in `src/lib/rate-limit.ts`. |
| 20 | B | `/app/onboarding` | `src/app/app/onboarding/page.tsx` | GREEN | `e2e/04-auth-and-app-gate.spec.ts` | HTTP `200`, `?stripe_mock_success=true` lands on Infrastructure step cleanly. |
| 21 | B | `/app/roles` | `src/app/app/roles/page.tsx` | GREEN | `e2e/04-auth-and-app-gate.spec.ts` | HTTP `200`, all 4 role cards display canonical `/app/dashboards/*` routes with header & footer. |
| 22 | B | `/app/guides/csv-import` | `src/app/app/guides/csv-import/page.tsx` | REFACTOR | `e2e/04-auth-and-app-gate.spec.ts` | Added `whiteSpace: 'nowrap'` on `<code>` header badges so `Player 1/2 Email` stay 1 line. |
| 23 | B | `/app/monitor` | `src/app/app/monitor/page.tsx` | REFACTOR | `e2e/04-auth-and-app-gate.spec.ts` | Rewrote unstyled Tailwind markup into clean dark-theme inline UI + `← Back to Dashboard` link + graceful `401`/`403` permission banner that stops retry polling spam. |
| 24 | B | `/app/team/profile` | `src/app/app/team/profile/page.tsx` | GREEN | `e2e/04-auth-and-app-gate.spec.ts` | HTTP `200`, `PlayerPassport` renders cleanly for `Test Referee` (radar chart, metrics, history). |

## Branch C — Role Dashboards (42 pages)

| # | Branch | Route | Source File | Status | E2E Spec | Notes |
|---:|---|---|---|---|---|---|
| 25 | C1 | `/app/dashboards/player` | `src/app/app/dashboards/player/page.tsx` | REFACTOR | `e2e/05-player-umpire.spec.ts` | Fixed global `--primary`/`--background-base` tokens (`globals.css`), dashboard shell sidebar clearance (`dashboards.module.css`), `UmpireClaimCard` right-edge `Claim` overflow + inline error + `/app/dashboards/player/umpire` redirect & link. |
| 26 | C1 | `/app/dashboards/player/profile` | `src/app/app/dashboards/player/profile/page.tsx` | REFACTOR | `e2e/05-player-umpire.spec.ts` | Aligned level calculation to `getXpLevel` (matches Player Hub), wired `Log Out` button (`POST /api/auth/signout`), wired `Link New Device` inline notice, fixed top-bar overlap via shared dashboard layout. |
| 27 | C1 | `/app/dashboards/player/tournaments/[id]` | `src/app/app/dashboards/player/tournaments/[id]/page.tsx` | GREEN | `e2e/05-player-umpire.spec.ts` | HTTP `200`, `Draws & Pools` tabs, `The Match Hub`, stats & `← Back to Global Hub` clean with zero overlap. |
| 28 | C1 | `/app/dashboards/player/tournaments/history` | `src/app/app/dashboards/player/tournaments/history/page.tsx` | REFACTOR | `e2e/05-player-umpire.spec.ts` | Fixed occluded `← Back to Global Hub` link via dashboard shell layout, fixed active filter pill contrast (`--primary`), fixed `StatusBadge` status logic, removed unused imports. |
| 29 | C1 | `/app/dashboards/player/umpire` | `src/app/app/dashboards/player/umpire/page.tsx` | REFACTOR | `e2e/05-player-umpire.spec.ts` | Rewrote unstyled Tailwind utility markup into dark-theme inline UI + added `← Back to Global Hub` link + trimmed inputs. |
| 30 | C1 | `/app/dashboards/player/umpire/[tournamentId]/[matchId]` | `src/app/app/dashboards/player/umpire/[tournamentId]/[matchId]/page.tsx` | REFACTOR | `e2e/05-player-umpire.spec.ts` | Added missing `GET /api/tournaments/[id]/matches/[matchId]` route (eliminates 404 stuck `Loading Arena...`), added `finally { setIsUpdating(false) }` deadlock fix on `handleScore`, added error & `PENDING`/`REQUIRES_INTERVENTION` screens, removed unused `Badge` import. |
| 31 | C2 | `/app/dashboards/host` | `src/app/app/dashboards/host/page.tsx` | REFACTOR | `e2e/06-host-command.spec.ts` | Spaced 3 KPI cards (`16px` gap + rounded borders), single-line `Registered Franchises` label, styled `Sandbox Mode` dark pill checkbox. |
| 32 | C2 | `/app/dashboards/host/profile` | `src/app/app/dashboards/host/profile/page.tsx` | REFACTOR | `e2e/06-host-command.spec.ts` | Added `← Back to Host Control Center` link, wired controlled form inputs with validation & inline session-save feedback banner. |
| 33 | C2 | `/app/dashboards/host/lifecycle` | `src/app/app/dashboards/host/lifecycle/page.tsx` | REFACTOR | `e2e/06-host-command.spec.ts` | Added `← Back to Host Control Center` link; moved `Simulate Persona` selector into a dedicated top toolbar bar above the 3D iframe (`LifecycleVisualizer.tsx`) so it no longer overlaps `Global View` / `Next State`. |
| 34 | C2 | `/app/dashboards/tournaments/create` | `src/app/app/dashboards/tournaments/create/page.tsx` | REFACTOR | `e2e/06-host-command.spec.ts` | Replaced broken Tailwind utility markup with dark-theme `create.module.css` (dark inputs, category pills, responsive grids, blue submit button) + added `← Back to Host Control Center` link. |
| 35 | C2 | `/app/dashboards/tournaments/marshall` | `src/app/app/dashboards/tournaments/marshall/page.tsx` | REFACTOR | `e2e/06-host-command.spec.ts` | Added `← Back to Host Control Center` link, replaced broken `document.cookie` logout with `POST /api/auth/signout`, spaced 4 KPI cards (`16px` gap) with single-line labels. |
| 36 | C2 | `/app/dashboards/tournaments/[id]` | `src/app/app/dashboards/tournaments/[id]/page.tsx` | GREEN | `e2e/06-host-command.spec.ts` | HTTP `200`, clean dark-theme Command Center with tabs (`Pre-Tournament`, `During Tournament`, `Post-Tournament`) and KPIs. |
| 37 | C2 | `/app/dashboards/tournaments/[id]/settings` | `src/app/app/dashboards/tournaments/[id]/settings/page.tsx` | GREEN | `e2e/06-host-command.spec.ts` | HTTP `200`, clean accordions & form layout, back link present. |
| 38 | C2 | `/app/dashboards/tournaments/[id]/staff` | `src/app/app/dashboards/tournaments/[id]/staff/page.tsx` | GREEN | `e2e/06-host-command.spec.ts` | HTTP `200`, clean two-column role delegation view, back link present. |
| 39 | C2 | `/app/dashboards/tournaments/[id]/pools` | `src/app/app/dashboards/tournaments/[id]/pools/page.tsx` | GREEN | `e2e/06-host-command.spec.ts` | HTTP `200` (clean after ENOSPC cleanup); renders registration-open guard with `Go Back` & host sidebar. |
| 40 | C2 | `/app/dashboards/tournaments/[id]/dispatcher` | `src/app/app/dashboards/tournaments/[id]/dispatcher/page.tsx` | REFACTOR | `e2e/06-host-command.spec.ts` | Added `← Back to Command Center` link above `Match Dispatcher` heading; DnD ready queue & court grid verified. |
| 41 | C2 | `/app/dashboards/tournaments/[id]/bracket` | `src/app/app/dashboards/tournaments/[id]/bracket/page.tsx` | REFACTOR | `e2e/06-host-command.spec.ts` | Extended `GET /api/tournaments/[id]/bracket` with `poolMatches` + fallback categories; renders `Pool Matches` grid when matches exist before `Pool` rows are created. |
| 42 | C2 | `/app/dashboards/tournaments/[id]/financials` | `src/app/app/dashboards/tournaments/[id]/financials/page.tsx` | REFACTOR | `e2e/06-host-command.spec.ts` | Replaced broken Tailwind layout with dark-theme `financials.module.css` (padded header, 3 side-by-side KPI cards, Revenue Auditing grid, Accounts Receivable + Ledger table), Next.js `Link` back button, interactive `Send Reminder` state. |
| 43 | C2 | `/app/dashboards/tournaments/[id]/operations` | `src/app/app/dashboards/tournaments/[id]/operations/page.tsx` | GREEN | `e2e/06-host-command.spec.ts` | HTTP `200` (clean after ENOSPC cleanup); SSE stream connected, 4 KPIs & 3 court cards evenly spaced, back link present. |
| 44 | C2 | `/app/dashboards/tournaments/[id]/matches/[matchId]/score` | `src/app/app/dashboards/tournaments/[id]/matches/[matchId]/score/page.tsx` | REFACTOR | `e2e/06-host-command.spec.ts` | Added `← Back to Command Center` link and fixed black-on-dark contrast on winner buttons (`color: '#f0f6fc', fontWeight: 700`). |
| 45 | C2 | `/app/dashboards/tournaments/[id]/matches/[matchId]/override` | `src/app/app/dashboards/tournaments/[id]/matches/[matchId]/override/page.tsx` | GREEN | `e2e/06-host-command.spec.ts` | HTTP `200` (clean after ENOSPC cleanup); withdrawal-status guard with legible `Go Back` button. |
| 46 | C3 | `/app/dashboards/referee` | `src/app/app/dashboards/referee/page.tsx` | GREEN | `e2e/07-ops-and-broadcast.spec.ts` | Verified HTTP `200` as `ref@tmsavannah.com` (seeded `APPROVED` staff row); shows `Purely Doubles Inaugural` & sandbox toggle cleanly. |
| 47 | C3 | `/app/dashboards/referee/tournaments/[tournamentId]` | `src/app/app/dashboards/referee/tournaments/[tournamentId]/page.tsx` | GREEN | `e2e/07-ops-and-broadcast.spec.ts` | Verified HTTP `200`, `← Back to Hub`, `Match Queue & Scoring` tab renders live courts & matches cleanly. |
| 48 | C3 | `/app/dashboards/referee/matches/[tournamentId]/[matchId]` | `src/app/app/dashboards/referee/matches/[tournamentId]/[matchId]/page.tsx` | REFACTOR | `e2e/07-ops-and-broadcast.spec.ts` | Fixed dead `/referee` redirects → `/app/dashboards/referee...`, added error/not-found fallback, handled `PENDING` match status cleanly. |
| 49 | C4 | `/app/dashboards/marshal` | `src/app/app/dashboards/marshal/page.tsx` | REFACTOR | `e2e/07-ops-and-broadcast.spec.ts` | Matched `MARSHALL`/`MARSHAL` role spelling and upgraded bare list to styled dark tournament assignment cards. |
| 50 | C4 | `/app/dashboards/marshal/[tournamentId]` | `src/app/app/dashboards/marshal/[tournamentId]/page.tsx` | REFACTOR | `e2e/07-ops-and-broadcast.spec.ts` | Replaced broken Tailwind utility markup in `MarshalClient.tsx` with dark-theme `marshal.module.css` + added `← Back to Court Marshal Hub` link. |
| 51 | C5 | `/app/dashboards/broadcaster` | `src/app/app/dashboards/broadcaster/page.tsx` | REFACTOR | `e2e/07-ops-and-broadcast.spec.ts` | Replaced external DiceBear avatar URL with local `BC` initials badge, responsive header wrapping, and safe `minHeight`. |
| 52 | C5 | `/app/dashboards/broadcaster/output` | `src/app/app/dashboards/broadcaster/output/page.tsx` | REFACTOR | `e2e/07-ops-and-broadcast.spec.ts` | Fixed `100vw` overflow → `100%`, added `← Control Desk` link (hidden in `?preview=true`), fixed `useLiveMatch` missing `tournamentId` (`400` loop). |
| 53 | C5 | `/app/dashboards/broadcaster/output/v2` | `src/app/app/dashboards/broadcaster/output/v2/page.tsx` | REFACTOR | `e2e/07-ops-and-broadcast.spec.ts` | Fixed `LiveClock` SSR hydration mismatch, CSS `flex-direction` typo, `100vw` overflow, replaced external w3schools video with local standby canvas, fixed `useLiveMatch`. |
| 54 | C5 | `/app/dashboards/broadcast` | `src/app/app/dashboards/broadcast/page.tsx` | REFACTOR | `e2e/07-ops-and-broadcast.spec.ts` | Fixed `100vw` overflow in `broadcaster.module.css` and `useLiveMatch` missing `tournamentId` (`400` loop). |
| 55 | C5 | `/app/dashboards/network` | `src/app/app/dashboards/network/page.tsx` | REFACTOR | `e2e/07-ops-and-broadcast.spec.ts` | Added `ALL SYSTEMS NOMINAL` status badge and `Open Live Telemetry Monitor →` link to `/app/monitor`. |
| 56 | C6 | `/app/dashboards/delegate` | `src/app/app/dashboards/delegate/page.tsx` | Pending | | Redirects → `/crisis` |
| 57 | C6 | `/app/dashboards/delegate/[tournamentId]` | `src/app/app/dashboards/delegate/[tournamentId]/page.tsx` | Pending | | |
| 58 | C6 | `/app/dashboards/delegate/crisis` | `src/app/app/dashboards/delegate/crisis/page.tsx` | Pending | | |
| 59 | C6 | `/app/dashboards/delegate/operations` | `src/app/app/dashboards/delegate/operations/page.tsx` | Pending | | |
| 60 | C6 | `/app/dashboards/delegate/audit` | `src/app/app/dashboards/delegate/audit/page.tsx` | Pending | | |
| 61 | C6 | `/app/dashboards/delegate/compliance` | `src/app/app/dashboards/delegate/compliance/page.tsx` | Pending | | |
| 62 | C6 | `/app/dashboards/delegate/financials` | `src/app/app/dashboards/delegate/financials/page.tsx` | Pending | | |
| 63 | C6 | `/app/dashboards/delegate/ledger` | `src/app/app/dashboards/delegate/ledger/page.tsx` | Pending | | |
| 64 | C6 | `/app/dashboards/delegate/settings` | `src/app/app/dashboards/delegate/settings/page.tsx` | Pending | | |
| 65 | C7 | `/app/dashboards/manager` | `src/app/app/dashboards/manager/page.tsx` | Pending | | |
| 66 | C7 | `/app/dashboards/validation` | `src/app/app/dashboards/validation/page.tsx` | Pending | | |

## Branch D — Smartwatch PWA (3 pages)

| # | Branch | Route | Source File | Status | E2E Spec | Notes |
|---:|---|---|---|---|---|---|
| 67 | D | `/watch` | `src/app/watch/page.tsx` | Pending | | |
| 68 | D | `/watch/score/[matchId]` | `src/app/watch/score/[matchId]/page.tsx` | Pending | | |
| 69 | D | `/watch/status` | `src/app/watch/status/page.tsx` | Pending | | |
