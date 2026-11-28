import type { Metadata } from 'next';
import { LegalDocumentView } from '@food-delvry/ui';

export const metadata: Metadata = {
  title: 'Terms & Conditions — GlassBite',
};

export default function TermsPage() {
  return (
    <LegalDocumentView
      kind="terms"
      audience="customer"
      appName="GlassBite"
    />
  );
}
