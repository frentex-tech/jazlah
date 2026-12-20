import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { Pages } from '@/features/content/pages';

// CMS-DSH-1: the static pages (no Figma frame). Hidden while the `content` flag is off; the API checks the `marketing` permission either way.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('content', locale);
  return <Pages />;
}
