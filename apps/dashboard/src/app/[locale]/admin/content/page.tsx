import { redirect } from '@/i18n/navigation';

// «المحتوى» has one page so far: the static pages.
export default async function Content({ params }: { params: Promise<{ locale: string }> }) {
  redirect({ href: '/admin/content/pages', locale: (await params).locale });
}
