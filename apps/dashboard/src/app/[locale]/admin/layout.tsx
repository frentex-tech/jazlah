import { getLocale, setRequestLocale } from 'next-intl/server';
import { Shell } from '@/components/shell/shell';
import { serverFlags } from '@/features/flags/backend';
import { operationsBackend } from '@/features/operations/backend';
import { PauseBanner, PauseProvider, PauseSwitch } from '@/features/operations/pause';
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
  const [paused, features] = await Promise.all([pauseState(), serverFlags(await getLocale())]);
  return (
    <PauseProvider initial={paused}>
      <Shell panel="admin" userName={await getStaffName('admin')} features={features} topBarExtra={<PauseSwitch />} banner={<PauseBanner />}>
        {children}
      </Shell>
    </PauseProvider>
  );
}
