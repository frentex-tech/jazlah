import { serverFlags } from '@/features/flags/backend';
import { redirect } from '@/i18n/navigation';

// «سوق الأعلاف» opens the listings moderation; while `feed` is off only the feed types are open (feed.md §1).
export default async function Feed({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { feed } = await serverFlags(locale);
  redirect({ href: feed ? '/admin/feed/listings' : '/admin/feed/types', locale });
}
