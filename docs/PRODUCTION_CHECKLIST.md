# Production Launch Checklist — GlassBite

## 1. Local Database & API Boot
1. Copy `.env.example` to `.env` at the repo root and fill in secrets.
2. Start PostgreSQL & Redis:
   ```bash
   docker compose up -d
   ```
3. Run Prisma migrations & seed sample data:
   ```bash
   npm run prisma:migrate --workspace=@food-delvry/api
   npm run prisma:seed --workspace=@food-delvry/api
   ```
4. Start the API server:
   ```bash
   npm run dev --workspace=@food-delvry/api
   ```

## 2. Google OAuth & Razorpay Configuration
- **Google Cloud Console:** Create OAuth 2.0 Client IDs for Web (`GOOGLE_CLIENT_ID_WEB` + `NEXT_PUBLIC_GOOGLE_CLIENT_ID`), iOS (`GOOGLE_CLIENT_ID_IOS`), and Android (`GOOGLE_CLIENT_ID_ANDROID`).
- **Razorpay Dashboard:**
  - Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `NEXT_PUBLIC_RAZORPAY_KEY_ID`.
  - Register Webhook URL: `https://<your-api-domain>/api/v1/webhooks/razorpay` with `payment.captured`, `payment.failed`, and `refund.processed` events, and set `RAZORPAY_WEBHOOK_SECRET`.

## 3. Security & Performance Verification
- Confirm `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are 32+ char random secrets.
- Verify `prefers-reduced-motion` and 60fps scroll performance on Liquid Glass blur layers.
- Run full monorepo verification before every release:
  ```bash
  npm run typecheck && npm run test && npm run build
  ```

## 4. Deployment Targets
- **Backend (`apps/api`):** Containerized NestJS on Cloud Run / Fly.io / ECS with managed PostgreSQL & Redis.
- **Web / Desktop (`apps/web`):** Vercel or Cloud Run (`next build && next start`).
- **Mobile (`apps/mobile`):** Expo Application Services (`eas build --platform all`) for Google Play Store & Apple App Store.
