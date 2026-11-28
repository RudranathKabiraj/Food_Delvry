
# Project Architecture & Engineering Rules

## 1. Locked Tech Stack
- **Monorepo:** Turborepo + pnpm (`apps/api`, `apps/web`, `apps/mobile`, `packages/shared`).
- **Web / Desktop:** Next.js (App Router, TypeScript, Tailwind CSS, `framer-motion` / `motion`).
- **Mobile (iOS & Android):** React Native + Expo (TypeScript, `expo-blur`, `react-native-reanimated`, `expo-haptics`).
- **Backend:** NestJS (TypeScript), Prisma ORM, PostgreSQL, Redis, Socket.io.
- **Shared Logic:** All Zod schemas, DTO types, Order State Machine transitions, and money/pricing helpers live in `packages/shared`.

## 2. Financial & Order Integrity Rules
- **Always store money in integer paise (`Int`, e.g., ₹199.00 = `19900`)** — never use floating-point numbers for currency.
- **Never trust client-calculated totals.** Always recompute subtotal, taxes, delivery fee, and discounts on the backend from DB prices.
- **Idempotent Webhooks:** Every Razorpay webhook must verify `X-Razorpay-Signature` and record `webhook_event_id` in the DB before mutating order/payment state.
- **Strict State Machine:** All order status changes must pass through the shared state machine transition validator.
- **Immutable Single-Role Accounts:** One email (`User.email`) and one verified phone (`User.phone`) are permanently bound to a single `UserRole` (`CUSTOMER`, `SHOPKEEPER`, or `RIDER`). Cross-role login or phone reuse must be rejected (`403` / `409`).

## 3. UI/UX Standards ("Liquid Glass" + Apple-Like Motion)
- Use translucent frosted surfaces (`backdrop-filter: blur(24px) saturate(180%)` on web, `BlurView` on mobile) with subtle `1px` specular inner borders.
- Prefer spring physics (`stiffness: 350, damping: 28, mass: 1`) over linear animations, and always respect `prefers-reduced-motion`.
- Maintain WCAG AA text contrast over all glass surfaces in both Light and Dark modes.
- **No emojis anywhere in the UI** — always use crisp vector icons (e.g., `lucide-react` on web, vector icons on mobile).

## 4. Loop Engineering & Modularity Workflow
- Work one module/task at a time from `docs/PLAN.md` (**Backend `apps/api` first**, then **Frontend `apps/web` & `apps/mobile`**).
- **Keep every file lightweight & modular:** Split by feature/responsibility (`modules/<feature>/`), aiming for **under ~200 lines per file**—never create monolithic 1,000+ line files.
- After implementing a task, run typecheck/lint/tests before marking it `[x]` in `docs/PLAN.md`.
