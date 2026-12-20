import { setRequestLocale } from 'next-intl/server';
import { requireFeature } from '@/features/flags/backend';
import { Popups } from '@/features/content/popups';

// CMS-DSH-1: the app pop-ups (no Figma frame). Hidden while the `content` flag is off; the API checks the `marketing` permission either way.
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireFeature('content', locale);
  return <Popups />;
}
