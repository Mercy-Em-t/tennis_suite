# 06 — Frontend, Personas & Screen Map Specification

**Repo:** `Mercy-Em-t/tennis_suite` | **Branch:** `work/reconciled-latest` (`a007e9f`) | **Base:** `origin/main` (`dd7e8b0`) | **Generated:** 2026-12-22

Programmatically scanned catalog of all **95 App Router pages** (`src/app/**/page.tsx`), component inventory (`src/components/`), WearOS shell status, As-Is vs As-Desired Frontend V&V checklist, and verbatim representative source code.

---

## 1. Reusable Component Inventory (`src/components/`)

| Folder | Count | Files |
|---|---|---|
| `(root)/` | 1 | `PwaRegistry.tsx` |
| `ai/` | 1 | `AgentChat.tsx` |
| `broadcast/` | 2 | `BroadcastHoldGraphic.tsx`, `BroadcasterOverlay.tsx` |
| `delegate/` | 1 | `MatchOverrideTool.tsx` |
| `director/` | 16 | `BracketReseeder.tsx`, `BroadcastQualityAlert.tsx`, `CommandTile.tsx`, `DirectorHeader.tsx`, `DirectorSidebar.tsx`, `DisputeQueue.tsx`, `DisqualificationPanel.tsx`, `EmergencyBroadcast.tsx`, `FinancialLedger.tsx`, `KillSwitch.tsx`, `MassRefundTrigger.tsx`, `OverrideConfirmationModal.tsx` (+4 more) |
| `host/` | 1 | `CrisisMap.tsx` |
| `lifecycle/` | 1 | `LifecycleVisualizer.tsx` |
| `manager/` | 1 | `ManagerDashboardClient.tsx` |
| `marketing/` | 3 | `AnimatedSections.tsx`, `MarketingFooter.tsx`, `MarketingNavbar.tsx` |
| `tennis/` | 3 | `DrawViewer.tsx`, `PlayerPassport.tsx`, `TournamentFactory.tsx` |
| `ui/` | 11 | `Badge.tsx`, `Button.tsx`, `Card.tsx`, `DeleteAccountModal.tsx`, `DynamicButton.tsx`, `ForbiddenAlert.tsx`, `GlassCard.tsx`, `GlobalSuspensionOverlay.tsx`, `LogoutButton.tsx`, `Sidebar.tsx`, `StatusBadge.tsx` |
| `watch/` | 2 | `WatchFrame.tsx`, `WatchScoringPad.tsx` |

## 2. Complete Screen-to-API & Role Matrix

### Public & Marketing (18 pages)

| Route URL | Mode | Backing APIs Detected | Role / Access |
|---|---|---|---|
| `/checkout` | Client | /api/payments/mpesa/status, /api/payments/mpesa/stkpush | Public |
| `/features` | Server | — | Public |
| `/host-onboarding` | Client | /api/auth/onboard-host | Public |
| `/leaderboards` | Client | /api/public/leaderboards | Public |
| `/live/[id]` | Client | /api/public/tournaments/$ | Public |
| `/login` | Client | /api/auth/login | Public |
| `/pricing` | Server | — | Public |
| `/privacy` | Server | — | Public |
| `/register` | Client | /api/auth/register | Public |
| `/terms` | Server | — | Public |
| `/tournaments/[id]/apply` | Client | /api/tournaments/$ | Public |
| `/tournaments/[id]/profile` | Server | — | Public |
| `/tournaments/[id]/register` | Client | /api/auth/guest-register, /api/public/tournaments/$ | Public |
| `/tournaments/[id]/staff/apply` | Client | /api/public/tournaments/$ | Public |
| `/tournaments` | Server (force-dynamic) | — | Public |
| `/about` | Client | — | Public |
| `/contact` | Client | /api/contact | Public |
| `/` | Server (force-dynamic) | — | Public |

### Host & Tournament Command Center (15 pages)

| Route URL | Mode | Backing APIs Detected | Role / Access |
|---|---|---|---|
| `/app/dashboards/host/lifecycle` | Client | — | HOST / ADMIN |
| `/app/dashboards/host` | Client | — | HOST / ADMIN |
| `/app/dashboards/host/profile` | Client | — | HOST / ADMIN |
| `/app/dashboards/tournaments/[id]/bracket` | Client | /api/tournaments/$ | HOST / ADMIN |
| `/app/dashboards/tournaments/[id]/dispatcher` | Client | /api/tournaments/$ | HOST / ADMIN |
| `/app/dashboards/tournaments/[id]/financials` | Client | /api/finance, /api/tournaments/$ | HOST / ADMIN |
| `/app/dashboards/tournaments/[id]/matches/[matchId]/override` | Client | /api/tournaments/$ | HOST / ADMIN |
| `/app/dashboards/tournaments/[id]/matches/[matchId]/score` | Client | /api/tournaments/$ | HOST / ADMIN |
| `/app/dashboards/tournaments/[id]/operations` | Client | /api/monitor/stream, /api/tournaments/$ | HOST / ADMIN |
| `/app/dashboards/tournaments/[id]` | Client | /api/tournaments/$ | HOST / ADMIN |
| `/app/dashboards/tournaments/[id]/pools` | Client | /api/tournaments/$ | HOST / ADMIN |
| `/app/dashboards/tournaments/[id]/settings` | Client | /api/tournaments/$, /api/upload | HOST / ADMIN |
| `/app/dashboards/tournaments/[id]/staff` | Client | /api/tournaments/$ | HOST / ADMIN |
| `/app/dashboards/tournaments/create` | Client | /api/tournaments | HOST / ADMIN |
| `/app/dashboards/tournaments/marshall` | Client | /api/tournaments, /api/tournaments/active | MARSHALL / HOST / ADMIN |

### Referee Workspace (3 pages)

| Route URL | Mode | Backing APIs Detected | Role / Access |
|---|---|---|---|
| `/app/dashboards/referee/matches/[tournamentId]/[matchId]` | Client | /api/match/score, /api/match/undo, /api/tournaments/$ | REFEREE / HOST / ADMIN |
| `/app/dashboards/referee` | Client | /api/referee/hub | REFEREE / HOST / ADMIN |
| `/app/dashboards/referee/tournaments/[tournamentId]` | Client | /api/referee/hub, /api/referee/matches/$ | REFEREE / HOST / ADMIN |

### Court Marshall Workspace (2 pages)

| Route URL | Mode | Backing APIs Detected | Role / Access |
|---|---|---|---|
| `/app/dashboards/marshal/[tournamentId]` | Server | — | MARSHALL / HOST / ADMIN |
| `/app/dashboards/marshall` | Server | — | MARSHALL / HOST / ADMIN |

### Player & Player-Umpire Workspace (7 pages)

| Route URL | Mode | Backing APIs Detected | Role / Access |
|---|---|---|---|
| `/app/dashboards/player` | Client | /api/player/dashboard, /api/player/umpire/claim | PLAYER (or any authenticated) |
| `/app/dashboards/player/profile` | Client | /api/player/dashboard | PLAYER (or any authenticated) |
| `/app/dashboards/player/tournaments/[id]` | Client | /api/player/tournaments/$ | PLAYER (or any authenticated) |
| `/app/dashboards/player/tournaments/history` | Client | /api/player/history | PLAYER (or any authenticated) |
| `/app/dashboards/player/umpire/[tournamentId]/[matchId]` | Client | /api/match/score, /api/match/undo, /api/tournaments/$ | PLAYER (or any authenticated) |
| `/app/dashboards/player/umpire` | Client | /api/player/umpire/claim | PLAYER (or any authenticated) |
| `/app/team/profile` | Server | — | PLAYER (or any authenticated) |

### Broadcaster & Network Workspace (4 pages)

| Route URL | Mode | Backing APIs Detected | Role / Access |
|---|---|---|---|
| `/app/dashboards/broadcast` | Server | — | BROADCASTER / ADMIN |
| `/app/dashboards/broadcaster/output` | Client | — | BROADCASTER / ADMIN |
| `/app/dashboards/broadcaster/output/v2` | Client | — | BROADCASTER / ADMIN |
| `/app/dashboards/broadcaster` | Client | — | BROADCASTER / ADMIN |

### Delegate, Manager, Network & Monitor (13 pages)

| Route URL | Mode | Backing APIs Detected | Role / Access |
|---|---|---|---|
| `/app/dashboards/delegate/[tournamentId]` | Client | /api/tournaments/$ | DIRECTOR / DELEGATE / ADMIN |
| `/app/dashboards/delegate/audit` | Server (force-dynamic) | — | DIRECTOR / DELEGATE / ADMIN |
| `/app/dashboards/delegate/compliance` | Server | — | DIRECTOR / DELEGATE / ADMIN |
| `/app/dashboards/delegate/crisis` | Server | — | DIRECTOR / DELEGATE / ADMIN |
| `/app/dashboards/delegate/financials` | Server | — | DIRECTOR / DELEGATE / ADMIN |
| `/app/dashboards/delegate/ledger` | Server | — | DIRECTOR / DELEGATE / ADMIN |
| `/app/dashboards/delegate/operations` | Server | — | DIRECTOR / DELEGATE / ADMIN |
| `/app/dashboards/delegate` | Server | — | DIRECTOR / DELEGATE / ADMIN |
| `/app/dashboards/delegate/settings` | Client | /api/director/settings | DIRECTOR / DELEGATE / ADMIN |
| `/app/dashboards/manager` | Server | — | MANAGER / ADMIN |
| `/app/dashboards/network` | Server | — | BROADCASTER / ADMIN |
| `/app/dashboards/validation` | Client | /api/match/score, /api/sync/offline, /api/validation/execute | DIRECTOR / DELEGATE / ADMIN |
| `/app/monitor` | Client | /api/monitor/intervene, /api/monitor/telemetry | MONITOR / ADMIN |

### App Shell / Onboarding / Guides (4 pages)

| Route URL | Mode | Backing APIs Detected | Role / Access |
|---|---|---|---|
| `/app/guides/csv-import` | Client | — | HOST / ADMIN |
| `/app/onboarding` | Client | /api/onboarding/initialize-factory, /api/onboarding/stripe-link | HOST / ADMIN |
| `/app` | Server | — | HOST / ADMIN |
| `/app/roles` | Client | — | HOST / ADMIN |

### Watch PWA (3 pages)

| Route URL | Mode | Backing APIs Detected | Role / Access |
|---|---|---|---|
| `/watch` | Server | — | Authenticated / Referee / Player-Umpire |
| `/watch/score/[matchId]` | Server | — | Authenticated / Referee / Player-Umpire |
| `/watch/status` | Server | — | Authenticated / Referee / Player-Umpire |

### Sandbox Pages (26 pages)

| Route URL | Mode | Backing APIs Detected | Role / Access |
|---|---|---|---|
| `/app/sandbox/automaton` | Client | /api/matches/$, /api/pools/$, /api/sandbox/hardcode | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/broadcaster/output` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/broadcaster` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/compliance` | Client | /api/compliance/archive-and-prune, /api/compliance/isolation-scan, /api/compliance/ledger-verify, /api/compliance/tax-export, /api/sandbox/compliance | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/delegate` | Client | /api/delegate/override, /api/matches/$, /api/sandbox/delegate | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/delegate/tournament/[id]` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/director` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/draws` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/host` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/host/tournament/[id]/dispatcher` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/host/tournament/[id]/invite` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/host/tournament/[id]` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/host/tournament/[id]/pools` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/marshall` | Client | /api/sandbox/hardcode, /api/tournaments/$ | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/marshall/tournament/[id]` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/monitor/court` | Client | /api/monitor/ping | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/monitor/dashboard` | Client | /api/monitor/stream | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/network` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/operations` | Client | /api/operations/clean-sessions, /api/operations/diagnostics, /api/operations/shift-handover, /api/operations/stream, /api/sandbox/operations | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/play6ump/player` | Client | /api/matches/$, /api/sandbox/play6ump | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/play6ump/referee` | Client | /api/matches/$, /api/sandbox/play6ump | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/registration` | Client | /api/sandbox/treasury, /api/tournaments/$ | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/team` | Client | /api/matches/$, /api/sandbox/hardcode | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/team/tournaments/[id]` | Client | — | Internal / Sandbox (Gate in Prod) |
| `/app/sandbox/tournament` | Client | — | Internal / Sandbox (Gate in Prod) |

## 3. WearOS Native Companion Shell (`watch-app/`)

- Located in `watch-app/app/src/main/java/com/tennissuite/watch/MainActivity.kt` (Kotlin + Jetpack Compose for WearOS).
- **As-Is Status:** Displays `"Tennis Suite"` / `"Watch connected."` with a stub `Sync` button (`TODO: Connect to API`).
- **Web Alternative Ready:** `/watch`, `/watch/score/[matchId]`, and `/watch/status` already implement the browser-based wrist PWA.

## 4. As-Is vs As-Desired Frontend V&V Checklist

| Area | As-Is State | As-Desired Target | V&V Test Criteria |
|---|---|---|---|
| **Sandbox Pages (23 pages)** | Compiled into production bundle under `/app/sandbox/*` | Gate behind `ENABLE_SANDBOX` or move to dev-only route | Verify `/app/sandbox/*` returns `404` when flag is false |
| **Responsive Mobile Layouts** | Marketing, Registration & Tournament Settings updated on Aug 5 (`MarketingFooter.tsx`, `preTournament.module.css`) | Verify 375px–1440px viewports across Host, Referee, Player & Checkout screens | Playwright viewport snapshot tests (375px, 768px, 1280px) |
| **Empty / Loading / Error States** | Mix of `swr`, inline `fetch`, and Server Components | Standardized loading skeletons, error boundaries, and offline banners on scoring screens | E2E tests simulate network error & empty DB state |
| **Offline Scoring UX** | `OfflineSyncManager` emits conflict callback | Visible online/offline indicator + split-brain resolution modal on Referee & Watch views | Playwright offline-toggle test queues points and reconciles on reconnect |
| **React Hooks Lint Warnings** | 160 ESLint warnings (including `set-state-in-effect` & `exhaustive-deps`) | Clean up critical hook warnings on interactive views | Zero `react-hooks/rules-of-hooks` warnings |
| **Custom Club Domain Pages** | `middleware.ts` rewrites custom hostnames to `/clubs/[hostname]/*` | Implement `src/app/clubs/[hostname]/page.tsx` (verify missing route!) | Smoke test with custom `Host` header returns styled club page |

## 5. Source Code Appendix — Representative Frontend Files

### `src/app/(marketing)/page.tsx`

```tsx
import React from 'react';
import Link from 'next/link';
import styles from './landing.module.css';

import { prisma } from '@/lib/prisma';

// Client Components
import { MarketingNavbar } from '@/components/marketing/MarketingNavbar';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { FadeInUp, FadeInScale, AnimatedCounter } from '@/components/marketing/AnimatedSections';

// UI Components
import { GlassCard } from '@/components/ui/GlassCard';
import { DynamicButton } from '@/components/ui/DynamicButton';
import { StatusBadge } from '@/components/ui/StatusBadge';

/* ─── Stats ─── */
const STATS = [
  { value: 12, suffix: '+', label: 'Tournaments Run' },
  { value: 480, suffix: '', label: 'Matches Scored' },
  { value: 96, suffix: '', label: 'Franchises Registered' },
  { value: 200, suffix: 'ms', label: 'Max Latency' },
];

/* ─── How it works steps for Organizers ─── */
const STEPS = [
  {
    num: '01',
    title: 'Launch a Tournament',
    desc: 'Set up your brackets, formats, and referee roles in minutes. Instant registration and secure Stripe payments built-in.',
  },
  {
    num: '02',
    title: 'Score Live On-Court',
    desc: 'Equip referees with a dedicated PWA for point-by-point live scoring. Works entirely offline, syncing automatically when connection returns.',
  },
  {
    num: '03',
    title: 'Broadcast to the World',
    desc: 'Fans and players watch real-time telemetry, live leaderboards, and cinematic streams with sub-200ms latency.',
  },
];

export const dynamic = 'force-dynamic';

export default async function LandingPage() {
  const activeTournaments = await prisma.tournament.findMany({
    where: {
      isActive: true,
      lifecyclePhase: { not: 'ARCHIVED' }
    },
    orderBy: { createdAt: 'desc' },
    take: 3
  });

  return (
    <div className={styles.page}>
      
      {/* ── Navbar (Client) ── */}
      <MarketingNavbar />

      {/* ── Hero ── */}
      <section className={styles.hero}>
        <div className={styles.heroMesh} />
        <div className={styles.heroGrid} />

        <FadeInUp style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className={styles.heroContent}>
            <div style={{ marginBottom: '32px' }}>
              <StatusBadge status="success" pulse>
                Tennis Suite Platform
              </StatusBadge>
            </div>

            <h1 className={styles.headline}>
              The Ultimate Tournament<br />
              <span className={styles.headlineAccent}>Management System</span>
            </h1>

            <p className={styles.subhead}>
              Host, manage, and broadcast your tennis tournaments swiftly. 
              Built for organizers who demand real-time telemetry, automated scoring, 
              and a professional-grade experience for every player and fan.
            </p>

            <div className={styles.ctaGroup}>
              <Link href="/host-onboarding">
                <DynamicButton variant="primary">
                  Start Hosting Today
                </DynamicButton>
              </Link>
              <Link href="#tournaments">
                <DynamicButton variant="secondary" icon="🏆">
                  Browse Tournaments
                </DynamicButton>
              </Link>
            </div>
          </div>
        </FadeInUp>
      </section>

      {/* ── Tournaments Grid ── */}
      <section className={styles.tournamentsSection} id="tournaments">
        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '8px' }}>Active Tournaments</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>Browse and join currently public tournaments hosted on the Tennis Suite platform.</p>
        
        <div className={styles.tournamentsGrid}>
          {activeTournaments.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No active tournaments at the moment. Check back soon!</p>
          ) : (
            activeTournaments.map(t => (
              <GlassCard key={t.id} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <StatusBadge 
                    status={
                      t.registrationPhase === 'PRE_REGISTRATION' ? 'warning' :
                      t.registrationPhase === 'CLOSED' ? 'info' : 
                      'success'
                    }
                  >
                    {
                      t.registrationPhase === 'PRE_REGISTRATION' ? 'Upcoming Registration' :
                      t.registrationPhase === 'CLOSED' ? 'Registration Closed - Onsite Only' : 
                      'Registration Open'
                    }
                  </StatusBadge>
                </div>
                
                <h3 className={styles.tcTitle}>
                  {t.name.split(' ').slice(0, -1).join(' ')}<br />
                  <span className={styles.headlineAccent}>{t.name.split(' ').slice(-1)}</span>
                </h3>
                
                <p className={styles.tcDesc}>
                  {t.location || 'Location TBD'} • {t.formatType || 'Open Format'}<br />
                  {t.prizeMoney ? `Prize Pool: ${t.prizeMoney}` : 'No Prize Pool'}
                </p>
                
                <div className={styles.tcCtaGroup} style={{ marginTop: 'auto', paddingTop: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  {t.registrationPhase !== 'CLOSED' && t.registrationPhase !== 'PRE_REGISTRATION' && (
                    <Link href={`/tournaments/${t.slug || t.id}/register`}>
                      <DynamicButton variant="primary" style={{ flex: 1, height: '44px', fontSize: '0.9rem' }}>
                        Register for Tournament
                      </DynamicButton>
                    </Link>
                  )}
                  <Link href={`/live/${t.slug || t.id}`}>
                    <DynamicButton variant="secondary" icon="📡" style={{ flex: 1, height: '44px', fontSize: '0.9rem' }}>
                      Watch Live Broadcast
                    </DynamicButton>
                  </Link>
                </div>
              </GlassCard>
            ))
          )}
        </div>

        <div style={{ marginTop: '48px', display: 'flex', justifyContent: 'center' }}>
          <Link href="/tournaments">
            <DynamicButton variant="secondary" style={{ padding: '0 32px', height: '48px' }}>
              View All Tournaments →
            </DynamicButton>
          </Link>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className={styles.howSection} id="how-it-works">
        <FadeInUp>
          <div style={{ textAlign: 'center' }}>
            <p className={styles.sectionLabel}>How It Works</p>
            <h2 className={styles.sectionTitle}>
              From setup to championship<br />in three simple steps.
            </h2>
          </div>
        </FadeInUp>

        <div className={styles.stepsGrid}>
          {STEPS.map((step, i) => (
            <FadeInUp key={step.num} delay={i * 0.12}>
              <GlassCard style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className={styles.stepNumber}>{step.num}</div>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepDesc}>{step.desc}</p>
              </GlassCard>
            </FadeInUp>
          ))}
        </div>
      </section>

      {/* ── Stats ── */}
      <section className={styles.statsSection}>
        <div className={styles.statsGrid}>
          {STATS.map((stat, i) => (
            <FadeInUp key={stat.label} delay={i * 0.1} style={{ flex: '1 1 auto' }}>
              <div className={styles.statBlock}>
                <div className={styles.statValue}>
                  <AnimatedCounter target={stat.value} suffix={stat.suffix} />
                </div>
                <div className={styles.statLabel}>{stat.label}</div>
              </div>
            </FadeInUp>
          ))}
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <FadeInScale className={styles.ctaBanner}>
        <div className={styles.ctaBannerGlow} />
        <div className={styles.ctaBannerText}>
          <h2 className={styles.ctaBannerTitle}>
            Ready to host your tournament?{' '}
            <span style={{ color: 'var(--accent)' }}>Get started in minutes.</span>
          </h2>
          <p className={styles.ctaBannerSub}>
            Join the premier platform for professional tournament management and live broadcast telemetry.
          </p>
        </div>
        <div className={styles.ctaBannerActions}>
          <Link href="/host-onboarding">
            <DynamicButton variant="primary">
              Host a Tournament →
            </DynamicButton>
          </Link>
          <span className={styles.ctaBannerNote}>Free to set up · Secure payments via Stripe</span>
        </div>
      </FadeInScale>

      {/* ── Footer ── */}
      <MarketingFooter />

    </div>
  );
}
```

### `src/app/(marketing)/(public)/tournaments/page.tsx`

```tsx
import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import styles from '../../landing.module.css';
import { GlassCard } from '@/components/ui/GlassCard';
import { DynamicButton } from '@/components/ui/DynamicButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { MarketingNavbar } from '@/components/marketing/MarketingNavbar';

export const dynamic = 'force-dynamic';

export default async function TournamentsDirectoryPage() {
  const tournaments = await prisma.tournament.findMany({
    where: {
      lifecyclePhase: { not: 'ARCHIVED' }
    },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div className={styles.page}>
      {/* ── Navbar ── */}
      <MarketingNavbar />

      {/* ── Directory Container ── */}
      <main style={{ flex: 1, padding: '120px 24px', position: 'relative', zIndex: 2, maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
        <div className={styles.heroBg} />
        <div className={styles.heroGlow} />

        <div style={{ marginBottom: '24px' }}>
          <Link href="/" style={{ color: 'var(--text-muted)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <span>←</span> Back to Home
          </Link>
        </div>

        <div style={{ marginBottom: '48px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '16px' }}>Tournament Directory</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>
            Browse active, upcoming, and past tournaments hosted on the Tennis Suite platform.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
          {tournaments.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No tournaments found.</p>
          ) : (
            tournaments.map(t => (
              <GlassCard key={t.id} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <StatusBadge 
                    status={
                      t.registrationPhase === 'PRE_REGISTRATION' ? 'warning' :
                      t.registrationPhase === 'CLOSED' ? 'info' : 
                      'success'
                    }
                    pulse={t.isActive}
                  >
                    {
                      t.registrationPhase === 'PRE_REGISTRATION' ? 'Upcoming Registration' :
                      t.registrationPhase === 'CLOSED' ? 'Registration Closed - Onsite Only' : 
                      'Registration Open'
                    }
                  </StatusBadge>
                </div>
                
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  {t.name}
                </h3>
                
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                  {t.location || 'Location TBD'} • {t.formatType || 'Open Format'}
                  <br/>
                  {t.prizeMoney ? `Prize Pool: ${t.prizeMoney}` : 'No Prize Pool'}
                </p>

                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>
                  📅 {new Date(t.createdAt).toLocaleDateString()}
                </div>
                
                <div style={{ marginTop: 'auto', paddingTop: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  {t.registrationPhase !== 'CLOSED' && t.registrationPhase !== 'PRE_REGISTRATION' && (
                    <Link href={`/tournaments/${t.slug || t.id}/register`} style={{ flex: 1, display: 'flex' }}>
                      <DynamicButton variant="primary" style={{ width: '100%', height: '40px', fontSize: '0.85rem', justifyContent: 'center' }}>
                        Register
                      </DynamicButton>
                    </Link>
                  )}
                  {t.registrationPhase === 'CLOSED' && (
                    <Link href={`/tournaments/${t.slug || t.id}/profile`} style={{ flex: 1, display: 'flex' }}>
                      <DynamicButton variant="primary" style={{ width: '100%', height: '40px', fontSize: '0.85rem', justifyContent: 'center' }}>
                        View Brackets
                      </DynamicButton>
                    </Link>
                  )}
                  <Link href={`/live/${t.slug || t.id}`} style={{ flex: 1, display: 'flex' }}>
                    <DynamicButton variant="secondary" icon="📡" style={{ width: '100%', height: '40px', fontSize: '0.85rem', justifyContent: 'center' }}>
                      {t.lifecyclePhase === 'POST_TOURNAMENT' ? 'Watch VOD' : 'Watch Live'}
                    </DynamicButton>
                  </Link>
                </div>
              </GlassCard>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
```

### `src/components/marketing/MarketingFooter.tsx`

```tsx
import React from 'react';
import Link from 'next/link';
import styles from '@/app/(marketing)/landing.module.css';

export function MarketingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerBrand}>
        <span className={styles.brandDot} />
        Tennis Suite
        <span className={styles.footerTagline}>Professional Tournament Engine</span>
      </div>
      <div className={styles.footerLinks}>
        <Link href="/about" className={styles.footerLink}>About Us</Link>
        <Link href="/pricing" className={styles.footerLink}>Pricing</Link>
        <Link href="/contact" className={styles.footerLink}>Contact</Link>
        <Link href="/terms" className={styles.footerLink}>Terms of Service</Link>
        <Link href="/privacy" className={styles.footerLink}>Privacy Policy</Link>
      </div>
    </footer>
  );
}
```

### `src/app/watch/page.tsx`

```tsx
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function WatchHome(props: { searchParams: Promise<{ tournamentId?: string }> }) {
  const searchParams = await props.searchParams;
  const tournamentId = searchParams.tournamentId;

  const whereClause: any = {};
  if (tournamentId) whereClause.tournamentId = tournamentId;

  // Fetch a match to score for the demo
  const match = await prisma.match.findFirst({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    include: { teamA: true, teamB: true }
  });

  return (
    <div className="flex flex-col items-center justify-center space-y-4 w-full h-full text-center">
      <h1 className="text-xl font-bold text-cyan-400">Tennis Suite</h1>
      <p className="text-xs text-neutral-400 max-w-[200px]">
        Select an action on your wrist.
      </p>
      
      <div className="flex flex-col space-y-2 w-full max-w-[240px]">
        {match ? (
          <Link
            href={`/watch/score/${match.id}`}
            className="w-full bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-600 rounded-full py-3 px-4 text-sm font-semibold transition-colors flex items-center justify-center space-x-2"
          >
            <span>Score Match</span>
            <span className="bg-cyan-500/20 text-cyan-400 text-[10px] px-2 py-0.5 rounded-full">
              LIVE
            </span>
          </Link>
        ) : (
          <div className="w-full bg-neutral-800 rounded-full py-3 px-4 text-sm font-semibold text-neutral-500">
            No Active Matches
          </div>
        )}
        
        <Link
          href="/watch/status"
          className="w-full bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-600 rounded-full py-3 px-4 text-sm font-semibold transition-colors"
        >
          Tournament Status
        </Link>
      </div>
    </div>
  );
}
```

### `watch-app/app/src/main/java/com/tennissuite/watch/MainActivity.kt`

```kotlin
package com.tennissuite.watch

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.wear.compose.material.Button
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.Text

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            TennisSuiteWatchApp()
        }
    }
}

@Composable
fun TennisSuiteWatchApp() {
    MaterialTheme {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "Tennis Suite",
                color = Color(0xFF22D3EE), // Cyan-400 equivalent
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center
            )
            Text(
                text = "Watch connected.",
                color = Color.LightGray,
                textAlign = TextAlign.Center
            )
            Button(
                onClick = { /* TODO: Connect to API */ },
                modifier = Modifier.background(Color.Transparent)
            ) {
                Text("Sync")
            }
        }
    }
}
```
