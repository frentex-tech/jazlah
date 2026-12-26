import { Toaster } from '@/components/ui/toast';
import type { FeatureFlags } from '@/features/flags/types';
import type { Panel } from '@/lib/session';
import { MobileNav } from './mobile-nav';
import { SideNav } from './side-nav';
import { TopBar } from './top-bar';

/**
 * Dashboard frame: side nav (260) on the start side, top bar and page content beside it. `topBarExtra` sits in the top
 * bar before the user; `features` hides the nav items of flags that are off, `me` the admin items outside the user's permissions; `banner` above every page of the panel (the admin pause switch and its banner).
 */
export function Shell({
  panel,
  userName,
  features,
  topBarExtra,
  banner,
  children,
}: {
  panel: Panel;
  userName: string;
  features?: FeatureFlags;
  topBarExtra?: React.ReactNode;
  banner?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-bg">
      <SideNav panel={panel} features={features} className="max-lg:hidden" />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          panel={panel}
          userName={userName}
          extra={topBarExtra}
          menu={
            <MobileNav>
              <SideNav panel={panel} features={features} />
            </MobileNav>
          }
        />
        <main className="flex flex-1 flex-col gap-s24 p-s16 md:gap-s32 md:p-s24">
          {banner}
          {children}
        </main>
      </div>
      <Toaster />
    </div>
  );
}
