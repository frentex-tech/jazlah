'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { FormField, fieldClass } from '@/components/ui/form-field';
import { Notice } from '@/components/ui/notice';
import { halalasToSar, sarToHalalas, type FinanceSettings } from './types';

export function FinanceSettingsCard() {
  const t = useTranslations('finance.settings');
  const [settings, setSettings] = useState<FinanceSettings | null>(null);
  const [minSar, setMinSar] = useState('100.00');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch('/api/admin/finance/settings', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as FinanceSettings;
      setSettings(data);
      setMinSar(halalasToSar(data.minPayoutHalalas));
    })();
  }, []);

  if (!settings) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    const minPayoutHalalas = sarToHalalas(minSar);
    if (minPayoutHalalas === null) {
      setError(t('invalidMin'));
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/finance/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          defaultCommissionBasisPoints: settings.defaultCommissionBasisPoints,
          payoutDay: settings.payoutDay,
          minPayoutHalalas,
        }),
      });
      if (!res.ok) throw new Error('failed');
      const updated = (await res.json()) as FinanceSettings;
      setSettings(updated);
      setMinSar(halalasToSar(updated.minPayoutHalalas));
      setSaved(true);
    } catch {
      setError(t('saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mb-s16 rounded-md border border-line bg-paper p-s20">
      <form onSubmit={handleSave} className="flex flex-wrap items-end justify-between gap-s16">
        <FormField label={t('minPayoutLabel')} hint={t('minPayoutHint')} error={error ?? undefined} className="min-w-[240px] flex-1">
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="text"
              inputMode="decimal"
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              value={minSar}
              onChange={(e) => setMinSar(e.target.value)}
              className={fieldClass(invalid)}
            />
          )}
        </FormField>
        <Button type="submit" disabled={saving}>
          {saving ? t('saving') : t('save')}
        </Button>
      </form>
      {saved && <Notice tone="info" className="mt-s12">{t('saved')}</Notice>}
    </section>
  );
}
