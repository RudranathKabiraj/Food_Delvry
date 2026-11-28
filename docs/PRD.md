# Product Requirements Document (PRD) — 3-Sided Food Delivery Platform

## 1. Vision & Overview
A production-ready, Swiggy-class, three-sided food delivery platform serving **Customers**, **Shopkeepers (Restaurant Partners)**, and **Delivery Partners (Riders)** across **iOS, Android, and Desktop Web**, featuring an **iOS 26/27-inspired "Liquid Glass"** design language and Apple-grade fluid spring animations.

---

## 2. User Roles & Authentication
- **Google Authentication (Primary):** One-tap Google Sign-In across Web, iOS, and Android.
- **Role-Based Onboarding:**
  - `CUSTOMER`: Instant access after Google Sign-In + location/address setup.
  - `SHOPKEEPER`: Partner onboarding with store details, FSSAI/GST info, bank/UPI payout details, and admin/auto verification.
  - `RIDER`: Driver onboarding with vehicle type, license/ID details, and availability toggle.
- **Phone Verification (Recommended for COD & Delivery):** OTP verification linked to user profile for COD eligibility and live delivery coordination.

---

## 3. Customer App (Mobile + Desktop Web)

### 3.1 Pages & Core Flows
1. **Splash & Auth Screen:** Google Sign-In button, animated Liquid Glass welcome card, guest browsing option (prompt auth at checkout).
2. **Location & Address Picker:** GPS auto-detect, map pin drop, search autocomplete, saved addresses (`Home`, `Work`, `Other`) with delivery instructions.
3. **Home Discovery Feed:**
   - Top floating glass bar with active address & search trigger.
   - Cuisine category pills, curated banners, "Top Rated", "Fast Delivery", "Pure Veg" filters.
   - Restaurant cards with hero image, rating, ETA, cost-for-two, and active offers.
4. **Search & Filter Page:** Instant search across restaurants and dishes, dietary filters (Veg/Non-Veg/Egg), sort by relevance/rating/delivery time/price.
5. **Restaurant Detail & Menu Page:**
   - Sticky glass header & category jump-bar.
   - Dish cards with veg/non-veg badge, description, price, and "Add" button.
   - **Customization Sheet/Modal:** Variants (e.g., Half/Full, Regular/Large) and Add-ons (e.g., Extra Cheese, Dips) with live total calculation.
   - Single-restaurant cart guard (prompt to clear cart if switching restaurants).
6. **Cart & Checkout Page:**
   - Itemized cart with quantity steppers, cooking instructions, and promo/coupon input.
   - Bill breakdown: Item Total, Delivery Fee, Packaging/Platform Fee, GST/Taxes, Discount, Grand Total.
   - **Payment Selection:**
     - **Razorpay:** UPI, Credit/Debit Cards, Netbanking, Wallets.
     - **Cash on Delivery (COD):** Shown only if eligible (e.g., cart ≤ ₹2,000, verified phone, no recent COD refusals).
7. **Live Order Tracking Page:**
   - Real-time animated status timeline (`Placed` → `Accepted & Preparing` → `Rider Assigned` → `Picked Up` → `Out for Delivery` → `Delivered`).
   - Live Rider location on map + ETA + Call/Chat with Rider/Shopkeeper.
   - Order cancellation window (before `PREPARING` or auto-refund if rejected).
8. **Orders History & Reorder:** Past & active orders, downloadable invoice/receipt, 1-tap "Reorder", and Ratings & Reviews submission (food + delivery).
9. **Profile, Favorites & Support:** Saved addresses, favorite restaurants, payment methods, help/refund ticket status, dark/light/auto glass theme toggle.

---

## 4. Shopkeeper (Partner) App (Mobile + Desktop Dashboard)

### 4.1 Pages & Core Flows
1. **Partner Auth & Store Onboarding:** Google Sign-In, store profile, address/geofence, cuisine tags, bank/UPI settlement details, store timings.
2. **Live Order Dashboard (Command Center):**
   - Master **Online / Offline** store toggle.
   - Real-time incoming order alert (persistent ring/chime + modal) with 1-tap **Accept** (set prep time) or **Reject** (select reason; triggers auto-refund if prepaid).
   - Tabs: `Incoming`, `Preparing`, `Ready for Pickup`, `Completed / Cancelled`.
   - Desktop view includes multi-column Kanban/split layout and **Thermal/PDF KOT (Kitchen Order Ticket)** print support.
3. **Menu & Inventory Manager:**
   - CRUD Categories and Menu Items (name, description, base price, veg/non-veg, image upload).
   - Variant & Add-on group builder.
   - Instant **In-Stock / Out-of-Stock** toggle per item.
4. **Offers & Coupons:** Create restaurant-level percentage or flat discounts with min-order rules.
5. **Earnings, Payouts & Analytics:** Daily/weekly/monthly revenue, commission breakdown, Razorpay settlement history, top-selling dishes.
6. **Store Settings:** Operating hours, holiday schedule, packaging fee, average prep time.

---

## 5. Delivery Partner (Rider) App (Mobile + Web)

### 5.1 Pages & Core Flows
1. **Rider Auth & KYC:** Google Sign-In, vehicle info, document upload.
2. **Duty & Dispatch Screen:**
   - **Go Online / Offline** toggle + background GPS location streaming.
   - Incoming delivery request card with pickup/drop distance, estimated payout, and Accept/Decline countdown.
3. **Active Delivery Flow:**
   - Step 1: Navigate to Restaurant → Mark **Arrived at Restaurant** → Verify Order ID → Mark **Picked Up**.
   - Step 2: Navigate to Customer → Mark **Arrived** → Collect **COD cash** (if COD, confirm collection) → Enter Delivery OTP (optional) → Mark **Delivered**.
4. **Earnings & Wallet:** Per-trip payout breakdown, COD cash-in-hand ledger, weekly settlement history.

---

## 6. Non-Functional & Edge-Case Requirements
- **Real-time Sync:** Order & Rider updates `< 1s` via WebSockets.
- **Payment Integrity:** Zero double charges; idempotent Razorpay webhooks; automatic refund on shopkeeper rejection or timeout.
- **Unaccepted Order Timeout:** Auto-cancel if Shopkeeper does not respond within `5 minutes` (configurable) and trigger instant refund if prepaid.
- **Accessibility & Performance:** 60/120fps animations with `prefers-reduced-motion` fallback; readable contrast on all Liquid Glass surfaces.
