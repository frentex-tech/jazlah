'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { cardClass } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { useRouter } from '@/i18n/navigation';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { SettingsTabs } from '@/features/operations/settings-tabs';
import { FEATURES, type FeatureFlags, type FeatureName } from './types';

const URL = '/api/admin/settings/features';

/**
 * «الميزات»: one switch per feature flag; each change asks first (customers see it at once), then saves that flag alone.
 * No Figma frame: the settings page identity (header, tabs, a card of switches).
 */
export function FeatureFlagsPage() {
  const t = useTranslations('features');
  const ts = useTranslations('state');
  const router = useRouter();
  const [state, setState] = useState<Partial<FeatureFlags> | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [pending, setPending] = useState<{ name: FeatureName; on: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setState('loading');
    try {
      setState(await panelFetch<Partial<FeatureFlags>>('admin', URL));
    } catch (e) {
      setState(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  async function save() {
    if (!pending) return;
    setSaving(true);
    try {
      setState(await panelFetch<Partial<FeatureFlags>>('admin', URL, { method: 'PATCH', body: JSON.stringify({ [pending.name]: pending.on }) }));
      toast('success', t(pending.on ? 'enabled' : 'disabled', { name: t(`list.${pending.name}.name`) }));
      setPending(null);
      router.refresh(); // the side nav reads the flags in the layout
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (code === PERMISSION_DENIED) setState('denied');
      toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : t('failed'));
      setPending(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      <SettingsTabs current="features" />
      {state === 'error' && <StateCard kind="error" className="h-[374px]" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
      {state === 'denied' && <StateCard kind="denied" className="h-[404px]" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
      {state === 'soon' && <StateCard kind="soon" className="h-[404px]" title={ts('soon.title')} body={ts('soon.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
      {state === 'loading' && (
        <div role="status" aria-label={t('loading')} className="flex w-full flex-col gap-s12">
          {FEATURES.map((f) => <Skeleton key={f} className="h-[72px]" />)}
        </div>
      )}
      {typeof state === 'object' && (
        <section aria-labelledby="features-title" className={cn(cardClass(), 'flex w-full flex-col p-s24')}>
          <h2 id="features-title" className="text-h2 text-ink">{t('section')}</h2>
          <p className="mb-s8 text-body-m text-ink-2">{t('hint')}</p>
          <ul className="flex flex-col divide-y divide-line">
            {FEATURES.filter((f) => f in state).map((f) => (
              <li key={f} className="flex items-center justify-between gap-s16 py-s12">
                <div className="flex min-w-0 flex-col gap-s4">
                  <span id={`feature-${f}`} className="text-label-m text-ink">{t(`list.${f}.name`)}</span>
                  <span className="text-body-m text-ink-2">{t(`list.${f}.body`)}</span>
                </div>
                <Switch label={t(`list.${f}.name`)} hideLabel checked={!!state[f]} onChange={(on) => setPending({ name: f, on })} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && !saving && setPending(null)}
        title={pending ? t(pending.on ? 'confirm.onTitle' : 'confirm.offTitle', { name: t(`list.${pending.name}.name`) }) : ''}
        body={pending ? t(pending.on ? 'confirm.onBody' : 'confirm.offBody') : undefined}
        confirmLabel={pending ? t(pending.on ? 'confirm.on' : 'confirm.off') : undefined}
        destructive={pending ? !pending.on : false}
        loading={saving}
        onConfirm={() => void save()}
      />
    </>
  );
}
