'use client';

import { Play, UploadSimple, X } from '@phosphor-icons/react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DatePicker } from '@/components/ui/date-picker';
import { FormField, InputField } from '@/components/ui/form-field';
import { Spinner } from '@/components/ui/spinner';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { uploadImage } from '@/features/catalog/client';
import { useRouter } from '@/i18n/navigation';
import { fieldErrors } from '@/features/catalog/client';
import { riyadhToday } from '@/lib/date';
import { ApiError, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { BatchCard, BatchState, useBatch } from './sacrifice-detail';
import { AREA, executeDetails, FAMILIES, PROOF_BYTES, PROOF_MAX, PROOF_TYPES, type ExecuteDraft, type Sacrifice } from './types';

type Item = { key: string; name: string; video: boolean; preview: string; mediaId?: string; failed?: boolean };
const VIDEO = PROOF_TYPES.filter((m) => m.startsWith('video/')).join(',');
/** ExecuteCharitySacrificeDto's field paths → the form field and its message. */
const API_FIELDS = {
  slaughteredAt: ['slaughteredAt', 'notInFuture'], familiesServed: ['familiesServed', 'range'],
  'distributionArea.ar': ['areaAr', 'length'], 'distributionArea.en': ['areaEn', 'length'], distributionArea: ['areaAr', 'bothOrNone'],
} as const;
const PHOTO = PROOF_TYPES.filter((m) => m.startsWith('image/')).join(',');

/**
 * «رفع توثيق الدفعة» (352:35085): the slaughter video and the distribution photos of a full batch, sent to every
 * contributor (FR-CHR-02), with the optional slaughter day, distribution area and families served. Agreed difference (no
 * contract field): no note to contributors.
 */
export function ProofForm({ id }: { id: string }) {
  const t = useTranslations('charity');
  const tp = useTranslations('charity.proof');
  const router = useRouter();
  const { batch, rows, load } = useBatch(id);
  const proof = useRef<HTMLElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string>();
  const [asking, setAsking] = useState(false);
  const [sending, setSending] = useState(false);
  const [details, setDetails] = useState<ExecuteDraft>({ slaughteredAt: '', areaAr: '', areaEn: '', familiesServed: '' });
  const [detailErrors, setDetailErrors] = useState<Partial<Record<keyof ExecuteDraft, string>>>({});
  const live = useRef(items);
  live.current = items;
  useEffect(() => () => live.current.forEach((i) => URL.revokeObjectURL(i.preview)), []);

  function add(files: File[], video: boolean) {
    setError(undefined);
    const room = PROOF_MAX - items.length + (video ? items.filter((i) => i.video).length : 0);
    for (const file of files.slice(0, Math.max(0, video ? 1 : room))) {
      if (!(PROOF_TYPES as readonly string[]).includes(file.type) || file.type.startsWith('video/') !== video) return setError(tp('badType'));
      if (file.size > PROOF_BYTES) return setError(tp('tooBig'));
      const item: Item = { key: crypto.randomUUID(), name: file.name, video, preview: URL.createObjectURL(file) };
      setItems((all) => {
        if (video) all.filter((i) => i.video).forEach((i) => URL.revokeObjectURL(i.preview));
        return [...(video ? all.filter((i) => !i.video) : all), item];
      });
      uploadImage('admin', 'charity.proof', file).then(
        (mediaId) => setItems((all) => all.map((i) => (i.key === item.key ? { ...i, mediaId } : i))),
        () => setItems((all) => all.map((i) => (i.key === item.key ? { ...i, failed: true } : i))),
      );
    }
  }
  const remove = (key: string) =>
    setItems((all) => {
      all.filter((i) => i.key === key).forEach((i) => URL.revokeObjectURL(i.preview));
      return all.filter((i) => i.key !== key);
    });

  const ready = items.filter((i) => i.mediaId);
  const busy = items.some((i) => !i.mediaId && !i.failed);
  const detailError = (code: string) => tp(`errors.${code}`, { min: AREA.min, max: AREA.max, fmin: FAMILIES.min, fmax: FAMILIES.max.toLocaleString('en') });
  const edit = (k: keyof ExecuteDraft, v: string) => {
    setDetails((d) => ({ ...d, [k]: v }));
    setDetailErrors((e) => Object.fromEntries(Object.entries(e).filter(([f]) => f !== k && !(k.startsWith('area') && f.startsWith('area')))));
  };
  const focusDetails = useRef(false);
  useEffect(() => {
    if (!focusDetails.current) return;
    focusDetails.current = false;
    proof.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [detailErrors]);

  function ask() {
    const checked = executeDetails(details, riyadhToday());
    focusDetails.current = !!checked.errors;
    if (checked.errors) return setDetailErrors(Object.fromEntries(Object.entries(checked.errors).map(([k, c]) => [k, detailError(c)])));
    if (ready.length === 0) {
      setError(tp('needOne'));
      proof.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
      return;
    }
    if (busy || items.some((i) => i.failed)) return setError(tp('notReady'));
    setError(undefined);
    setAsking(true);
  }
  async function send() {
    setAsking(false);
    setSending(true);
    try {
      const s = await panelFetch<Sacrifice>('admin', `/api/admin/charity/sacrifices/${id}/execute`, { method: 'POST', body: JSON.stringify({ proofMediaIds: ready.map((i) => i.mediaId), ...executeDetails(details, riyadhToday()).value }) });
      toast('success', tp('sent', { number: s.number }));
      router.push(`/admin/charity/${id}`);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (code === 'CHARITY_SACRIFICE_NOT_FULL') void load();
      // The API's details errors land on their fields, with the message of that field's rule.
      const fields = Object.keys(fieldErrors(e) ?? {}).flatMap((f) => (f in API_FIELDS ? [API_FIELDS[f as keyof typeof API_FIELDS]] : []));
      if (fields.length) {
        setDetailErrors(Object.fromEntries(fields.map(([k, code]) => [k, detailError(code)])));
        setSending(false);
        return;
      }
      setError(tp(code === 'CHARITY_SACRIFICE_NOT_FULL' ? 'notFull' : code === 'VALIDATION_FAILED' ? 'notReady' : 'failed'));
      setSending(false);
    }
  }

  const number = typeof batch === 'object' ? batch.number : '';
  const full = typeof batch === 'object' && batch.status === 'full';
  return (
    <>
      <PageHeader breadcrumb={tp('breadcrumb', { number })} title={tp('title')} actions={full && <Button loading={sending} onClick={ask}>{tp('send')}</Button>} />
      {typeof batch !== 'object' ? (
        <BatchState batch={batch} onRetry={() => void load()} />
      ) : (
        <div className="flex w-full flex-col items-start gap-s20 lg:flex-row">
          {full ? (
            <section ref={proof} aria-labelledby="proof-files" className="flex w-full min-w-0 flex-col gap-s20">
              <h2 id="proof-files" className="text-h3 text-ink">{tp('files')}</h2>
              <div className="grid grid-cols-1 gap-s16 md:grid-cols-2">
                <Zone label={tp('video')} accept={VIDEO} items={items.filter((i) => i.video)} disabled={sending} onAdd={(f) => add(f, true)} onRemove={remove} />
                <Zone label={tp('photos')} accept={PHOTO} multiple items={items.filter((i) => !i.video)} disabled={sending || items.length >= PROOF_MAX} onAdd={(f) => add(f, false)} onRemove={remove} />
              </div>
              <p className="text-caption text-ink-2">{tp('limits', { max: PROOF_MAX })}</p>
              {error && <p role="alert" className="text-body-m text-danger">{error}</p>}
              <hr className="border-line" />
              <h3 className="text-label-m text-ink">{tp('details')}</h3>
              <div className="grid grid-cols-1 gap-s16 md:grid-cols-2">
                <FormField label={tp('slaughteredAt')} hint={tp('optional')} error={detailErrors.slaughteredAt}>
                  {({ id: fid, describedBy, invalid }) => <DatePicker id={fid} field aria-describedby={describedBy} invalid={invalid} value={details.slaughteredAt} onChange={(v) => edit('slaughteredAt', v)} />}
                </FormField>
                <InputField label={tp('familiesServed')} hint={tp('optional')} inputMode="numeric" dir="ltr" className="rtl:text-end" value={details.familiesServed} error={detailErrors.familiesServed} onChange={(e) => edit('familiesServed', e.target.value)} />
                <InputField label={tp('areaAr')} hint={tp('areaHint')} maxLength={AREA.max} value={details.areaAr} error={detailErrors.areaAr} onChange={(e) => edit('areaAr', e.target.value)} />
                <InputField label={tp('areaEn')} hint={tp('areaHint')} maxLength={AREA.max} dir="ltr" value={details.areaEn} error={detailErrors.areaEn} onChange={(e) => edit('areaEn', e.target.value)} />
              </div>
            </section>
          ) : (
            <StateCard kind="search" className="w-full" title={tp('notFull')} body="" action={<Button variant="secondary" onClick={() => router.push(`/admin/charity/${id}`)}>{t('view')}</Button>} />
          )}
          <BatchCard batch={batch} rows={rows} />
        </div>
      )}
      <ConfirmDialog open={asking} onOpenChange={setAsking} title={tp('confirmTitle')} body={tp('confirmBody', { number })} confirmLabel={tp('send')} onConfirm={() => void send()} />
    </>
  );
}

function Zone({ label, accept, multiple, items, disabled, onAdd, onRemove }: {
  label: string; accept: string; multiple?: boolean; items: Item[]; disabled?: boolean; onAdd: (files: File[]) => void; onRemove: (key: string) => void;
}) {
  const tp = useTranslations('charity.proof');
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const showDrop = multiple || items.length === 0;
  return (
    <div className="flex flex-col gap-s8">
      <span className="text-label-m text-ink">{label}</span>
      {items.map((i) => (
        <figure key={i.key} className="relative aspect-video overflow-hidden rounded-sm border border-line bg-sand">
          {i.video ? (
            <video src={i.preview} muted preload="metadata" className="h-full w-full object-cover" aria-label={i.name} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- a local preview (object URL) of the chosen file
            <img src={i.preview} alt={i.name} className="h-full w-full object-cover" />
          )}
          {i.video && (
            <span aria-hidden className="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full bg-paper text-ember">
              <Play size={20} weight="fill" />
            </span>
          )}
          {!i.mediaId && !i.failed && (
            <span className="absolute inset-0 flex items-center justify-center gap-s8 bg-scrim text-label-m text-paper"><Spinner />{tp('uploading')}</span>
          )}
          {i.failed && <figcaption role="alert" className="absolute inset-x-0 bottom-0 bg-danger px-s12 py-s4 text-caption text-paper">{tp('failedFile')}</figcaption>}
          <button type="button" aria-label={tp('remove', { name: i.name })} onClick={() => onRemove(i.key)}
            className="absolute end-s8 top-s8 flex size-11 items-center justify-center rounded-sm bg-paper text-ink shadow-float">
            <X size={16} aria-hidden />
          </button>
        </figure>
      ))}
      {showDrop && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); if (!disabled) onAdd([...e.dataTransfer.files]); }}
          className={cn('flex min-h-32 md:aspect-video w-full flex-col items-center justify-center gap-s8 rounded-sm border border-dashed text-body-m text-ink-2 disabled:opacity-50', over ? 'border-ember bg-sand' : 'border-line bg-paper')}
        >
          <UploadSimple size={24} aria-hidden />
          {tp('drop')}
          <span className="sr-only">{label}</span>
        </button>
      )}
      <input ref={input} type="file" hidden accept={accept} multiple={multiple} aria-label={label}
        onChange={(e) => { onAdd([...(e.target.files ?? [])]); e.target.value = ''; }} />
    </div>
  );
}
