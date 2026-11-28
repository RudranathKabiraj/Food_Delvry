import Link from 'next/link';
import { ArrowLeft, ShieldCheck, FileText } from 'lucide-react';
import { GlassCard } from './GlassCard';

export type LegalAudience = 'customer' | 'partner' | 'rider';

interface LegalDocumentViewProps {
  kind: 'privacy' | 'terms';
  audience: LegalAudience;
  appName: string;
  contactEmail?: string;
}

const EFFECTIVE_DATE = 'November 27, 2026';

export function LegalDocumentView({
  kind,
  audience,
  appName,
  contactEmail = 'support@glassbite.in',
}: LegalDocumentViewProps) {
  const isPrivacy = kind === 'privacy';

  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-black/5 px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-black/10 dark:border-white/12 dark:bg-white/5 dark:hover:bg-white/10"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {appName}
        </Link>
        <Link
          href={isPrivacy ? '/terms' : '/privacy'}
          className="text-xs font-semibold text-[var(--accent)] hover:underline"
        >
          {isPrivacy ? 'View Terms & Conditions' : 'View Privacy Policy'}
        </Link>
      </div>

      <GlassCard className="p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)]/12 text-[var(--accent)]">
            {isPrivacy ? (
              <ShieldCheck className="h-5 w-5" />
            ) : (
              <FileText className="h-5 w-5" />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {appName} • Effective {EFFECTIVE_DATE}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--text-secondary)]">
          {isPrivacy ? (
            <>
              <section>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  1. Information We Collect
                </h2>
                <p className="mt-1.5">
                  {appName} collects only the information needed to provide food
                  ordering, kitchen fulfillment, and delivery services:
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>
                    <strong className="text-[var(--text-primary)]">Account Info:</strong>{' '}
                    Name, email address, phone number (+91 OTP verification), and
                    Google Sign-In profile if you choose Google authentication.
                  </li>
                  <li>
                    <strong className="text-[var(--text-primary)]">Location &amp; Addresses:</strong>{' '}
                    {audience === 'rider'
                      ? 'Live GPS coordinates while on active delivery duty to share order tracking with customers and dispatch nearby pickups.'
                      : 'Delivery or restaurant address and coordinates to compute ETAs and route orders accurately.'}
                  </li>
                  <li>
                    <strong className="text-[var(--text-primary)]">Device &amp; Push Tokens:</strong>{' '}
                    Firebase Cloud Messaging (FCM) / Apple Push Notification (APNs)
                    device tokens to deliver real-time order and delivery alerts.
                  </li>
                </ul>
              </section>

              <section>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  2. Payments &amp; Third-Party Services
                </h2>
                <p className="mt-1.5">
                  Online payments are processed securely by{' '}
                  <strong className="text-[var(--text-primary)]">Razorpay</strong>.
                  GlassBite does not store raw card numbers, UPI PINs, or CVV
                  codes. SMS OTP messages are dispatched via our configured SMS
                  gateway solely for login and verification.
                </p>
              </section>

              <section>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  3. Data Sharing &amp; Retention
                </h2>
                <p className="mt-1.5">
                  We never sell your personal data. Order details are shared only
                  between the customer, the fulfilling restaurant partner, and the
                  assigned delivery rider as required to complete your order.
                </p>
              </section>

              <section>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  4. Account &amp; Data Deletion (Play Store &amp; App Store)
                </h2>
                <p className="mt-1.5">
                  You may request complete deletion of your account and associated
                  personal data at any time by emailing{' '}
                  <a
                    href={`mailto:${contactEmail}?subject=Account%20Deletion%20Request`}
                    className="font-semibold text-[var(--accent)] underline"
                  >
                    {contactEmail}
                  </a>{' '}
                  from your registered email or phone number. Verified requests are
                  completed within 7 business days, subject to statutory tax and
                  invoice retention laws.
                </p>
              </section>
            </>
          ) : (
            <>
              <section>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  1. Acceptance of Terms
                </h2>
                <p className="mt-1.5">
                  By creating an account or using {appName}, you agree to these
                  Terms &amp; Conditions and our{' '}
                  <Link
                    href="/privacy"
                    className="font-semibold text-[var(--accent)] underline"
                  >
                    Privacy Policy
                  </Link>
                  . You must be at least 18 years old to register.
                </p>
              </section>

              <section>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  2. Role-Specific Responsibilities
                </h2>
                {audience === 'customer' && (
                  <p className="mt-1.5">
                    Customers agree to provide accurate delivery addresses,
                    reachable phone numbers, and verify delivery OTPs on arrival.
                    Abuse of Cash on Delivery (COD) or fraudulent chargebacks may
                    result in COD restrictions or account suspension.
                  </p>
                )}
                {audience === 'partner' && (
                  <p className="mt-1.5">
                    Restaurant Partners must maintain valid FSSAI licensing,
                    accurate menu pricing and availability, hygienic packaging, and
                    timely order preparation. Rejected prepaid orders are
                    automatically refunded to the customer.
                  </p>
                )}
                {audience === 'rider' && (
                  <p className="mt-1.5">
                    Delivery Riders must hold a valid driving license, vehicle
                    registration, and complete KYC verification. Riders must
                    confirm pickup PINs and delivery OTPs accurately and remit
                    collected COD cash as settled.
                  </p>
                )}
              </section>

              <section>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  3. Pricing, Cancellations &amp; Refunds
                </h2>
                <p className="mt-1.5">
                  All prices are displayed in INR (₹) inclusive of applicable
                  taxes, packaging, and delivery fees shown at checkout. If a
                  restaurant rejects or cancels a prepaid order, a full refund is
                  initiated to your original payment method via Razorpay.
                </p>
              </section>

              <section>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  4. Contact
                </h2>
                <p className="mt-1.5">
                  For support, disputes, or legal notices, contact{' '}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="font-semibold text-[var(--accent)] underline"
                  >
                    {contactEmail}
                  </a>
                  .
                </p>
              </section>
            </>
          )}
        </div>
      </GlassCard>
    </main>
  );
}
