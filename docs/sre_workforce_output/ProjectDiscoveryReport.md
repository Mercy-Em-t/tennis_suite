# Project Discovery Report: Tennis Suite

## 1. Executive Summary
The "Tennis Suite" is a comprehensive, full-stack Next.js application designed to manage every aspect of tennis tournaments, from player registration and pool generation to live match scoring, officiating, and financial ledgers.

## 2. Technical Stack
- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL (via Prisma ORM)
- **Authentication**: JWT/Role-based access control
- **Payments**: Stripe & M-Pesa integrations
- **Other Key Libraries**: Tailwind CSS, Framer Motion, Recharts, Upstash Redis.

## 3. Core Architecture
- `src/app/api`: Contains ~53 modular API namespaces covering AI, payments, IoT (smartwatches), webhooks, inventory, disputes, CRM, broadcast, and more.
- `src/app/app/roles`: Suggests dedicated role-based dashboards (e.g., Director, Referee, Player).
- `prisma/schema.prisma`: A highly normalized schema with 23+ models tracking users, tournaments, matches, pools, staff, ledgers, inventory, and incidents.

## 4. Key Findings
- **Officiating & IoT**: The system supports live match scoring with offline support (`offlineVersion`), umpire assignments, and specific code violations/disputes handling.
- **Financial Engine**: Built-in support for payments, broker fees (RainmakerFee), partner payouts, and a unified ledger.
- **Fan Engagement**: Features fan predictions, sponsor ROI tracking, and public broadcast APIs.

*Report generated autonomously by SRE Workforce Emulation.*
