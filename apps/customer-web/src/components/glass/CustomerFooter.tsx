import Link from 'next/link';
import { UtensilsCrossed, Smartphone, Globe, Mail, Share2 } from 'lucide-react';

export function CustomerFooter() {
  return (
    <footer className="mt-16 border-t border-black/10 bg-[var(--glass-bg)] backdrop-blur-xl dark:border-white/10">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-8 dark:border-white/10">
          <p className="text-lg font-extrabold tracking-tight">
            For better experience, download the GlassBite app now
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="#google-play"
              className="inline-flex items-center gap-2.5 rounded-xl bg-black px-4 py-2.5 text-white transition hover:opacity-90 dark:bg-white dark:text-black"
            >
              <Smartphone className="h-5 w-5" />
              <div className="text-left leading-tight">
                <span className="block text-[10px] uppercase opacity-80">
                  Get it on
                </span>
                <span className="text-sm font-bold">Google Play</span>
              </div>
            </a>
            <a
              href="#app-store"
              className="inline-flex items-center gap-2.5 rounded-xl bg-black px-4 py-2.5 text-white transition hover:opacity-90 dark:bg-white dark:text-black"
            >
              <Smartphone className="h-5 w-5" />
              <div className="text-left leading-tight">
                <span className="block text-[10px] uppercase opacity-80">
                  Download on the
                </span>
                <span className="text-sm font-bold">App Store</span>
              </div>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 pt-10 text-sm sm:grid-cols-3 lg:grid-cols-5">
          <div className="col-span-2 sm:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
                <UtensilsCrossed className="h-4 w-4" />
              </div>
              <span className="text-lg font-extrabold">GlassBite</span>
            </div>
            <p className="mt-3 text-xs text-[var(--text-secondary)]">
              © 2026 GlassBite Technologies Pvt. Ltd.
            </p>
          </div>

          <div className="flex flex-col gap-2 text-[var(--text-secondary)]">
            <h3 className="font-bold text-[var(--text-primary)]">Company</h3>
            <Link href="/" className="hover:text-[var(--text-primary)]">About Us</Link>
            <Link href="/" className="hover:text-[var(--text-primary)]">Careers</Link>
            <Link href="/" className="hover:text-[var(--text-primary)]">Team</Link>
            <Link href="/search" className="hover:text-[var(--text-primary)]">Explore</Link>
          </div>

          <div className="flex flex-col gap-2 text-[var(--text-secondary)]">
            <h3 className="font-bold text-[var(--text-primary)]">Contact us</h3>
            <Link href="/" className="hover:text-[var(--text-primary)]">Help &amp; Support</Link>
            <a href="http://localhost:3001" className="hover:text-[var(--text-primary)]">
              Partner with us
            </a>
            <a href="http://localhost:3002" className="hover:text-[var(--text-primary)]">
              Ride with us
            </a>

            <h3 className="mt-4 font-bold text-[var(--text-primary)]">Legal</h3>
            <Link href="/" className="hover:text-[var(--text-primary)]">Terms &amp; Conditions</Link>
            <Link href="/" className="hover:text-[var(--text-primary)]">Privacy Policy</Link>
          </div>

          <div className="flex flex-col gap-2 text-[var(--text-secondary)]">
            <h3 className="font-bold text-[var(--text-primary)]">Available in</h3>
            <span>Bengaluru</span>
            <span>Mumbai</span>
            <span>Delhi</span>
            <span>Hyderabad</span>
            <span>Pune</span>
            <span>Kolkata</span>
          </div>

          <div className="flex flex-col gap-3 text-[var(--text-secondary)]">
            <h3 className="font-bold text-[var(--text-primary)]">Social Links</h3>
            <div className="flex items-center gap-3">
              <a href="#web" aria-label="Website" className="hover:text-[var(--accent)]">
                <Globe className="h-4 w-4" />
              </a>
              <a href="#share" aria-label="Share" className="hover:text-[var(--accent)]">
                <Share2 className="h-4 w-4" />
              </a>
              <a href="#mail" aria-label="Email" className="hover:text-[var(--accent)]">
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
