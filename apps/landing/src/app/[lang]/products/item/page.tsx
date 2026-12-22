import { permanentRedirect } from 'next/navigation';
import { langOf, type LangParams } from '@/seo';
import { url } from '@/site';

type Props = LangParams & {
  searchParams: Promise<{ id?: string | string[] }>;
};

export default async function LegacyProductRedirectPage({ params, searchParams }: Props) {
  const lang = await langOf(params);
  const { id } = await searchParams;
  const raw = Array.isArray(id) ? id[0] : id;
  const trimmed = raw?.trim();
  if (trimmed) {
    permanentRedirect(url(lang, `products/${encodeURIComponent(trimmed)}/`));
  }
  permanentRedirect(url(lang, 'products/'));
}
