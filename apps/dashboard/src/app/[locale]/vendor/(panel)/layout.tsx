import { getLocale, setRequestLocale } from 'next-intl/server';
import { Shell } from '@/components/shell/shell';
import { serverFlags } from '@/features/flags/backend';
import { FeaturesProvider } from '@/features/flags/context';
import { getStaffName } from '@/lib/staff';

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  // The flags hide the nav items of features that are off (the store's stories).
  const features = await serverFlags(await getLocale());
  return (
    <Shell panel="vendor" userName={await getStaffName('vendor')} features={features}>
      <FeaturesProvider value={features}>{children}</FeaturesProvider>
    </Shell>
  );
}
