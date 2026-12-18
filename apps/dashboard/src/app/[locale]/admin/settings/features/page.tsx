import { setRequestLocale } from 'next-intl/server';
import { FeatureFlagsPage } from '@/features/flags/feature-flags';

// v1.1 feature flags: switch each new feature on or off (no Figma frame).
export default async function FeaturesPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <FeatureFlagsPage />;
}
