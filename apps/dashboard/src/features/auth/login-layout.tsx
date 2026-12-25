import { ChartLineUp, ListChecks, LockSimple } from '@phosphor-icons/react/dist/ssr';
import { getTranslations } from 'next-intl/server';
import Image from 'next/image';
import { LocaleSwitch } from '@/components/shell/locale-switch';
import type { Session } from '@/lib/session';

// Sign-in frame: calm white form on the start side, deep burgundy brand area on the end side.
// Below 1024px one column: the form comes first and is visible without scrolling.
export async function LoginLayout({ panel, children }: { panel: Session; children: React.ReactNode }) {
  const t = await getTranslations(`login.${panel}`);
  const points = [
    { icon: ListChecks, weight: 'fill' as const, title: t('p1'), body: t('p1b') },
    { icon: ChartLineUp, weight: 'regular' as const, title: t('p2'), body: t('p2b') },
    { icon: LockSimple, weight: 'regular' as const, title: t('p3'), body: t('p3b') },
  ];
  return (
    <div className="flex min-h-screen bg-bg">
      <main className="relative flex min-w-0 flex-1 items-center justify-center px-s16 pb-s24 pt-16 sm:px-s20 lg:px-20 lg:py-16">
        <div className="absolute end-s16 top-s16 sm:end-s24 sm:top-s24">
          <LocaleSwitch />
        </div>
        <div className="flex w-full max-w-[422px] flex-col items-center gap-s24">
          <div className="flex flex-col items-center gap-s8">
            <Image src="/logo-jazla-on-light.svg" alt="JAZLA" width={56} height={55} priority />
            <p className="text-label-m text-muted">{t('brand')}</p>
          </div>
          {children}
        </div>
      </main>

      <aside className="flex w-1/2 shrink-0 flex-col items-start justify-between border-s border-brand-2 bg-brand p-16 max-lg:hidden">
        <Image src="/logo-jazla.svg" alt="" width={84} height={82} priority />
        <div className="flex max-w-[520px] flex-col gap-s32 text-paper">
          <div className="flex flex-col gap-s12">
            <h2 className="font-display text-display-l text-paper">{t('heroTitle')}</h2>
            <p className="text-body-l text-sand">{t('heroBody')}</p>
          </div>
          <ul className="flex flex-col gap-s20">
            {points.map((p) => (
              <li key={p.title} className="flex items-start gap-s16">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-brand-2 text-gold-light">
                  <p.icon size={20} weight={p.weight} aria-hidden />
                </span>
                <span className="flex flex-col gap-s4">
                  <span className="text-h3 text-paper">{p.title}</span>
                  <span className="text-body-m text-sand">{p.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

/** Digits in a code: the API's AUTH_OTP_LENGTH, mirrored by the OTP_LENGTH setting (4 to 8, 6 by default). */
export const otpLength = () => Math.min(8, Math.max(4, Number(process.env.OTP_LENGTH) || 6));

/** The 422px white card that holds each step. */
export function LoginCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full max-w-[422px] flex-col items-stretch gap-s24 rounded-lg border border-line bg-paper p-s32 max-sm:p-s20">
      {children}
    </div>
  );
}

export function CardTitle({ title, subtitle }: { title: string; subtitle: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-s8">
      <h1 className="font-display text-h1 text-ink">{title}</h1>
      <p className="text-body-m text-ink-2">{subtitle}</p>
    </div>
  );
}
