# Master Implementation Plan (Phases → Modules → Tasks → Subtasks)

Track progress here. Complete each module vertically (Backend + Shared + Web + Mobile + Tests) before moving to the next.

---

## Phase 1: Foundation, Monorepo, Design System & Auth
- [x] **Module 1.1: Monorepo & Core Infrastructure**
  - [x] Task 1.1.1: Initialize Turborepo + npm workspaces (`apps/api`, `apps/web`, `apps/mobile`, `packages/shared`)
    - [x] Subtask: Root `package.json`, `turbo.json`, `tsconfig.base.json`, `.gitignore`
    - [x] Subtask: Docker Compose for local PostgreSQL + Redis
    - [x] Subtask: `.env.example` files for API, Web, and Mobile
  - [x] Task 1.1.2: Initialize `packages/shared`
    - [x] Subtask: Order State Machine enum & valid transition validator
    - [x] Subtask: Shared Zod schemas & TypeScript DTOs (Auth, Restaurant, Menu, Order, Payment, Rider)
    - [x] Subtask: Pure pricing/tax/discount calculation helpers (in paise)
- [x] **Module 1.2: Database Schema & Backend Core (`apps/api`)**
  - [x] Task 1.2.1: Setup NestJS + Prisma + PostgreSQL
    - [x] Subtask: Author `prisma/schema.prisma` (`User`, `Address`, `Restaurant`, `MenuCategory`, `MenuItem`, `Order`, `Payment`, `WebhookEvent`, `RiderProfile`, `Delivery`, `Review`, `Payout`)
    - [x] Subtask: Create seed script (`prisma/seed.ts`) — *(Note: run `docker compose up -d` then `prisma:migrate` & `prisma:seed` when DB is running)*
- [x] **Module 1.3: Liquid Glass Design System (`apps/web` & `apps/mobile`)**
  - [x] Task 1.3.1: Web Liquid Glass UI Kit (Next.js + Tailwind + Motion)
    - [x] Subtask: Glass tokens (`GlassCard`, `GlassSheet`, `GlassNavPill`, `SpringButton`, adaptive light/dark theme)
  - [x] Task 1.3.2: Mobile Liquid Glass UI Kit (Expo + Reanimated + Expo Blur)
    - [x] Subtask: Native `GlassCard`, `FloatingGlassTabBar`, `SpringPressable` + `expo-haptics`
- [x] **Module 1.4: Google Authentication & RBAC**
  - [x] Task 1.4.1: Backend `/auth/google`, `/auth/refresh`, `/auth/logout`, `/auth/me`
    - [x] Subtask: Verify Google `idToken`, issue Access + Refresh JWTs, RBAC `@Roles()` guard
  - [x] Task 1.4.2: Web & Mobile Google Sign-In + Role Onboarding screens

---

## Phase 2: Discovery, Storefront & Menu Engine
- [x] **Module 2.1: Customer Location & Restaurant Discovery**
  - [x] Task 2.1.1: Address CRUD & geospatial restaurant search API
    - [x] Subtask: `GET /restaurants` with lat/lng distance, cuisine, veg-only, rating, and search query
  - [x] Task 2.1.2: Customer Home Feed & Search UI (Web + Mobile)
    - [x] Subtask: Address picker modal/sheet, Liquid Glass category pills, restaurant cards with hero transitions
- [x] **Module 2.2: Restaurant Detail & Menu Customization**
  - [x] Task 2.2.1: Menu API & Customization UI
    - [x] Subtask: Sticky category tabs, veg/non-veg badges, variant & add-on selection sheet, single-restaurant cart guard

---

## Phase 3: Cart, Checkout & Payments (Razorpay + COD)
- [x] **Module 3.1: Cart & Pricing Engine**
  - [x] Task 3.1.1: Persistent Cart state (Web + Mobile) & server-side quote endpoint (`POST /orders/quote`)
    - [x] Subtask: Promo/coupon validation, GST, delivery fee, packaging fee
- [x] **Module 3.2: Razorpay & COD Checkout**
  - [x] Task 3.2.1: Backend Order Creation, Razorpay Order API, Signature Verification & Idempotent Webhooks
    - [x] Subtask: `POST /orders`, `POST /orders/:id/verify-payment`, `POST /webhooks/razorpay`
    - [x] Subtask: COD eligibility rules & direct `PLACED` creation
  - [x] Task 3.2.2: Web (`checkout.js`) & Mobile (`react-native-razorpay`) Checkout UI

---

## Phase 4: Real-Time Order Lifecycle & Rider Dispatch
- [x] **Module 4.1: Socket.io & Redis Geo-Dispatch**
  - [x] Task 4.1.1: Real-time gateway for `order:{id}`, `restaurant:{id}`, `rider:{id}`
    - [x] Subtask: Live order status & Rider GPS emitters
- [x] **Module 4.2: Delivery Rider App & Flow**
  - [x] Task 4.2.1: Rider Online/Offline toggle, GPS streaming, Accept/Decline dispatch
  - [x] Task 4.2.2: Pickup → Out for Delivery → COD Cash Collection → Delivered flow + Rider Earnings ledger

---

## Phase 5: Shopkeeper (Partner) Portal
- [x] **Module 5.1: Partner Onboarding & Live Order Command Center**
  - [x] Task 5.1.1: Store KYC/profile, Online/Offline toggle, incoming order sound/push alerts
  - [x] Task 5.1.2: Accept/Reject/Preparing/Ready transitions + Desktop KOT receipt print view
- [x] **Module 5.2: Menu, Inventory, Offers & Payouts**
  - [x] Task 5.2.1: Full Menu CRUD (categories, items, variants, add-ons, stock toggle)
  - [x] Task 5.2.2: Restaurant coupons & Earnings/Settlements dashboard

---

## Phase 6: Testing, Optimization & Production Launch
- [x] **Module 6.1: Automated Testing & QA**
  - [x] Task 6.1.1: Unit tests (pricing, coupons, order state machine, RBAC, Geo, Razorpay HMAC, Partner refunds)
  - [x] Task 6.1.2: Monorepo typecheck & build verification across all 4 workspaces
- [x] **Module 6.2: Performance, Security & Deployment**
  - [x] Task 6.2.1: Production Launch Checklist (`docs/PRODUCTION_CHECKLIST.md`)
