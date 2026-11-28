import type { Metadata } from 'next';
import { LegalDocumentView } from '@food-delvry/ui';

export const metadata: Metadata = {
  title: 'Terms & Conditions — GlassBite Partner',
};

export default function PartnerTermsPage() {
  return (
    <LegalDocumentView
      kind="terms"
      audience="partner"
      appName="GlassBite Partner"
    />
  );
}
