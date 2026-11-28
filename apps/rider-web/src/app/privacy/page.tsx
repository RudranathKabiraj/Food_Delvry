import type { Metadata } from 'next';
import { LegalDocumentView } from '@food-delvry/ui';

export const metadata: Metadata = {
  title: 'Privacy Policy — GlassBite Rider',
};

export default function RiderPrivacyPolicyPage() {
  return (
    <LegalDocumentView
      kind="privacy"
      audience="rider"
      appName="GlassBite Rider"
    />
  );
}
