import { tabBar, tabClass } from '@/components/ui/tab-styles';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

const PAGES = { staff: '/admin/staff', roles: '/admin/staff/roles' } as const;

/** «الموظفون» and «الصلاحيات» (one menu item, as their breadcrumbs say): links drawn as the DS «Tabs» (16:471), as settings. */
export function StaffTabs({ current }: { current: keyof typeof PAGES }) {
  const t = useTranslations('staff.tabs');
  return (
    <nav aria-label={t('label')} className={tabBar}>
      {(Object.keys(PAGES) as (keyof typeof PAGES)[]).map((k) => {
        const active = k === current;
        return (
          <Link key={k} href={PAGES[k]} aria-current={active ? 'page' : undefined} className={tabClass(active)}>
            {t(k)}
          </Link>
        );
      })}
    </nav>
  );
}
