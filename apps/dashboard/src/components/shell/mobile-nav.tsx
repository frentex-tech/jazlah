'use client';

import { List, X } from '@phosphor-icons/react';
import * as Dialog from '@radix-ui/react-dialog';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { usePathname } from '@/i18n/navigation';

/** Below 1024px the side nav (`children`) opens as a drawer from the start side, from the hamburger in the top bar. */
export function MobileNav({ children }: { children: React.ReactNode }) {
  const t = useTranslations('nav');
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  // Widening past 1024px (a tablet turned sideways) shows the side nav again: the modal drawer must not stay mounted.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    const close = () => wide.matches && setOpen(false);
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label={t('open')}
        className="flex size-11 shrink-0 items-center justify-center rounded-sm border border-line bg-paper text-ink transition-colors duration-150 hover:bg-sand lg:hidden"
      >
        <List size={22} aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim/55 data-[state=closed]:animate-overlay-out data-[state=open]:animate-overlay-in motion-reduce:animate-none lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          // A link to the page already open changes no pathname, so the tap itself closes the drawer.
          onClick={(e) => (e.target as Element).closest('a') && setOpen(false)}
          className="fixed inset-y-0 start-0 z-50 flex shadow-float ltr:data-[state=closed]:animate-drawer-out-ltr ltr:data-[state=open]:animate-drawer-in-ltr rtl:data-[state=closed]:animate-drawer-out-rtl rtl:data-[state=open]:animate-drawer-in-rtl motion-reduce:animate-none lg:hidden"
        >
          <Dialog.Title className="sr-only">{t('label')}</Dialog.Title>
          {children}
          <Dialog.Close
            aria-label={t('close')}
            className="absolute end-s12 top-s12 flex size-11 items-center justify-center rounded-sm text-sand transition-colors duration-150 hover:bg-brand-2 hover:text-paper"
          >
            <X size={22} aria-hidden />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
