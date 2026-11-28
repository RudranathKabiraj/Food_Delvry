# Technical Requirements Document (TRD) — Architecture & Specs

## 1. Monorepo & Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Monorepo** | Turborepo + pnpm workspaces | Shared packages, unified scripts, fast cached builds |
| **Desktop / Web** | Next.js (App Router, TypeScript) | Customer Web, Shopkeeper Desktop Dashboard, Rider Web |
| **Mobile (iOS & Android)** | React Native + Expo (TypeScript) | Native Customer, Shopkeeper, and Rider mobile apps |
| **Backend API** | Node.js + NestJS (TypeScript) | REST API, RBAC, Business Logic, Razorpay Webhooks |
| **Database & ORM** | PostgreSQL + Prisma ORM | ACID transactions for orders, payments, and ledgers |
| **Cache & Pub/Sub** | Redis | Rate limiting, Socket.io adapter, Rider geo-indexing (`GEOADD`) |
| **Real-time Engine** | Socket.io | Live order status, incoming order alerts, Rider GPS stream |
| **Shared Package** | `packages/shared` | Zod schemas, TypeScript DTOs, Order State Machine, pricing utils |

### Repository Layout
```text
d:\Food_Delvry\
├── apps/
│   ├── api/          # NestJS + Prisma + Socket.io + Redis
│   ├── web/          # Next.js (Customer + Shopkeeper Desktop + Rider)
│   └── mobile/       # Expo React Native (iOS & Android)
├── packages/
│   └── shared/       # Shared types, Zod validators, constants, state machine
├── docs/             # PRD.md, TRD.md, PLAN.md
└── .agents/rules/    # Project-wide engineering rules
```

---

## 2. Authentication & Security Architecture
- **Google OAuth 2.0 / OIDC:**
  - Mobile uses `@react-native-google-signin/google-signin` (or Expo AuthSession) to obtain a Google `idToken`.
  - Web uses Google Identity Services (`@react-oauth/google` or NextAuth/custom OAuth) to obtain `idToken`.
  - Backend `/auth/google` verifies the `idToken` with Google's public keys (`google-auth-library`), upserts the user, and issues:
    - Short-lived **Access JWT** (`15m`)
    - HttpOnly / Secure **Refresh Token** (`30d`, rotated & stored hashed in DB/Redis)
- **RBAC Guards:** NestJS `@Roles('CUSTOMER' | 'SHOPKEEPER' | 'RIDER' | 'ADMIN')` guard on every protected route.
- **API Hardening:** Helmet, CORS allowlist, rate limiting (`@nestjs/throttler`), Zod/class-validator DTO validation, parameterized Prisma queries.

---

## 3. Payment & Order State Machine Architecture

### 3.1 Razorpay Flow (Prepaid)
1. `POST /orders` validates cart prices **server-side** (never trust client totals), creates `Order` (`PENDING_PAYMENT`) and calls Razorpay `orders.create({ amount: totalPaise, currency: 'INR', receipt: orderNumber })`.
2. Client launches Razorpay Checkout (`react-native-razorpay` on mobile, `checkout.js` on web).
3. Client calls `POST /orders/:id/verify-payment` with `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`.
4. Backend verifies HMAC-SHA256 signature AND also listens to `POST /webhooks/razorpay` (`payment.captured`, `payment.failed`, `refund.processed`) using `X-Razorpay-Signature` and a unique `webhook_event_id` table for **strict idempotency**.
5. On verified payment → Order transitions to `PLACED` → Socket.io emits `order:new` to `restaurant:{restaurantId}`.

### 3.2 COD Flow
1. `POST /orders` checks COD eligibility (`totalPaise <= MAX_COD_PAISE`, phone verified, user not blocked for COD).
2. Creates `Order` directly in `PLACED` with `paymentMethod: 'COD'`, `paymentStatus: 'PENDING'`.
3. When Rider marks `DELIVERED`, `paymentStatus` transitions to `PAID` and Rider's `codCashInHandPaise` ledger is incremented.

### 3.3 Order State Machine
```text
PENDING_PAYMENT ──(payment_verified)──▶ PLACED
COD Checkout    ──────────────────────▶ PLACED
PLACED          ──(shopkeeper_accept)─▶ PREPARING
PLACED          ──(shopkeeper_reject / timeout)─▶ CANCELLED (auto-refund if PAID)
PREPARING       ──(shopkeeper_ready)──▶ READY_FOR_PICKUP
READY_FOR_PICKUP──(rider_picked_up)───▶ OUT_FOR_DELIVERY
OUT_FOR_DELIVERY──(rider_delivered)───▶ DELIVERED
```

---

## 4. Real-Time & Geo-Dispatch (Socket.io + Redis)
- **Rooms:**
  - `order:{orderId}` — Customer, Shopkeeper, and assigned Rider subscribe for live status & ETA.
  - `restaurant:{restaurantId}` — Shopkeeper devices subscribe for instant new-order chimes.
  - `rider:{riderId}` — Rider receives dispatch offers.
- **Geo-Dispatch:** Online riders emit `rider:location` (`lat`, `lng`) every `5–10s`; backend updates Redis `GEOADD riders:online lng lat riderId` and matches nearest available riders when an order approaches `READY_FOR_PICKUP`.

---

## 5. UI/UX Design System: "Liquid Glass" + Apple-Like Motion
- **Web (Next.js + Tailwind CSS):**
  - Translucent surfaces: `backdrop-filter: blur(24px) saturate(180%)`
  - Adaptive tints: `rgba(255, 255, 255, 0.65)` (Light) / `rgba(28, 28, 30, 0.55)` (Dark)
  - Specular inner-rim border: `1px solid rgba(255, 255, 255, 0.35)` + soft ambient shadow.
  - Motion: `framer-motion` / `motion` spring presets (`stiffness: 350, damping: 28, mass: 1`), shared `layoutId` hero transitions, and floating pill navigation.
- **Mobile (Expo / React Native):**
  - `expo-blur` (`BlurView`) + layered semi-transparent `LinearGradient` specular borders.
  - `react-native-reanimated` for 120fps UI-thread spring physics, gesture-driven bottom sheets (`@gorhom/bottom-sheet`), and `expo-haptics` tactile feedback.
