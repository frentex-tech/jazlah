import { getLocale, setRequestLocale } from 'next-intl/server';
import { Shell } from '@/components/shell/shell';
import { serverFlags } from '@/features/flags/backend';
import { FeaturesProvider } from '@/features/flags/context';
import { operationsBackend } from '@/features/operations/backend';
import { PauseBanner, PauseProvider, PauseSwitch } from '@/features/operations/pause';
import { adminMe } from '@/features/staff/me';
import { MeProvider } from '@/features/staff/me-context';
import { PermissionGate } from '@/features/staff/permission-gate';
import { getStaffName } from '@/lib/staff';

/**
 * The ordering pause, read on every admin page (FR-SCH-07) from the public client settings, so every admin sees it; null
 * when it cannot be read (API down, or NOT_IMPLEMENTED until SCH-API-1 lands): the header switch and banner are hidden.
 */
async function pauseState() {
  try {
    const r = await operationsBackend().pause(await getLocale());
    return r.ok ? r.data : null;
  } catch {
    return null;
  }
}

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const lang = await getLocale();
  const [paused, features, me] = await Promise.all([pauseState(), serverFlags(lang), adminMe(lang)]);
  return (
    <MeProvider initial={me}>
      <PauseProvider initial={paused}>
        <Shell panel="admin" userName={await getStaffName('admin')} features={features} topBarExtra={<PauseSwitch />} banner={<PauseBanner />}>
          <FeaturesProvider value={features}>
            <PermissionGate>{children}</PermissionGate>
          </FeaturesProvider>
        </Shell>
      </PauseProvider>
    </MeProvider>
  );
}
