import type { Metadata } from 'next';
import { LegalDocumentView } from '@food-delvry/ui';

export const metadata: Metadata = {
  title: 'Privacy Policy — GlassBite Partner',
};

export default function PartnerPrivacyPolicyPage() {
  return (
    <LegalDocumentView
      kind="privacy"
      audience="partner"
      appName="GlassBite Partner"
    />
  );
}
