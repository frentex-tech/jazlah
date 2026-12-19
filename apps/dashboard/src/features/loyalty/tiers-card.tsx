'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { InputField } from '@/components/ui/form-field';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { ApiError, NOT_IMPLEMENTED, panelFetch } from '@/lib/panel-fetch';
import { readTiers, TIER_BOUNDS, type LoyaltyTiers } from './types';

type Key = keyof LoyaltyTiers;
const KEYS: Key[] = ['goldTierPoints', 'platinumTierPoints'];
const URL = '/api/admin/loyalty/tiers';
const draftOf = (t: LoyaltyTiers) => ({ goldTierPoints: String(t.goldTierPoints), platinumTierPoints: String(t.platinumTierPoints) });

/** «مستويات العضوية» (#174, no frame; the rules card's layout): the points of the last 365 days that reach gold and platinum. */
export function TiersCard() {
  const t = useTranslations('loyalty.tiers');
  const ts = useTranslations('state');
  const [saved, setSaved] = useState<LoyaltyTiers | 'loading' | 'failed'>('loading');
  const [draft, setDraft] = useState<Record<Key, string>>();
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    panelFetch<LoyaltyTiers>('admin', URL).then((s) => (setSaved(s), setDraft(draftOf(s))), () => setSaved('failed'));
  }, []);
  if (saved === 'failed') return null; // the rules card above shows the page's own failure states

  const message = (code: string) => (code === 'aboveGold' ? t('aboveGold') : code === 'required' ? t('required') : t('range', { min: TIER_BOUNDS.goldTierPoints[0], max: TIER_BOUNDS.goldTierPoints[1].toLocaleString('en') }));
  async function save() {
    if (!draft || saving) return;
    const r = readTiers(draft);
    if (r.errors) return setErrors(Object.fromEntries(Object.entries(r.errors).map(([k, c]) => [k, message(c as string)])));
    setSaving(true);
    try {
      const s = await panelFetch<LoyaltyTiers>('admin', URL, { method: 'PUT', body: JSON.stringify(r.value) });
      setSaved(s);
      setDraft(draftOf(s));
      setErrors({});
      toast('success', t('saved'));
    } catch (e) {
      const fields = fieldErrors(e);
      if (fields) setErrors(Object.fromEntries(Object.entries(fields).filter(([k]) => k in TIER_BOUNDS).map(([k, c]) => [k, message(c)])));
      else toast('error', e instanceof ApiError && e.code === NOT_IMPLEMENTED ? ts('soon.toast') : t('failed'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate aria-labelledby="tiers" className="flex w-full flex-col gap-s16 rounded-md border border-line bg-paper p-s20" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <div className="flex flex-col gap-s4">
        <h2 id="tiers" className="text-h3 text-ink">{t('title')}</h2>
        <p className="text-body-m text-ink-2">{t('body')}</p>
      </div>
      {!draft ? (
        <Skeleton className="h-[90px] w-full" />
      ) : (
        <div className="grid grid-cols-1 gap-x-s16 gap-y-s20 sm:grid-cols-2 xl:grid-cols-4">
          {KEYS.map((k) => (
            <InputField key={k} label={t(k)} hint={t(`${k}Hint`)} inputMode="numeric" dir="ltr" className="rtl:text-end" value={draft[k]} error={errors[k]}
              onChange={(e) => { setDraft({ ...draft, [k]: e.target.value }); setErrors({}); }} />
          ))}
        </div>
      )}
      <div className="flex justify-end gap-s12">
        <Button type="submit" loading={saving} disabled={!draft}>{t('save')}</Button>
        <Button variant="secondary" disabled={saving || typeof saved !== 'object'} onClick={() => { if (typeof saved === 'object') setDraft(draftOf(saved)); setErrors({}); }}>{t('cancel')}</Button>
      </div>
    </form>
  );
}
