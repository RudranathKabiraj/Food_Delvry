import type { Metadata } from 'next';
import { LegalDocumentView } from '@food-delvry/ui';

export const metadata: Metadata = {
  title: 'Privacy Policy — GlassBite',
};

export default function PrivacyPolicyPage() {
  return (
    <LegalDocumentView
      kind="privacy"
      audience="customer"
      appName="GlassBite"
    />
  );
}
