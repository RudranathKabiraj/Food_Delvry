import type { Metadata } from 'next';
import { LegalDocumentView } from '@food-delvry/ui';

export const metadata: Metadata = {
  title: 'Terms & Conditions — GlassBite Rider',
};

export default function RiderTermsPage() {
  return (
    <LegalDocumentView
      kind="terms"
      audience="rider"
      appName="GlassBite Rider"
    />
  );
}
