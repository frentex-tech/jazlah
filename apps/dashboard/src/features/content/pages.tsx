'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { PanelLoading } from '@/components/shell/panel-loading';
import { Button } from '@/components/ui/button';
import { FormField, fieldClass } from '@/components/ui/form-field';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { MarketingTabs } from '@/features/campaigns/marketing-tabs';
import { dayOf, timeOf } from '@/lib/date';
import { blocksOf, type Block, type Run } from '@/lib/markdown';
import { failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { PAGE_MAX, SLUGS, type Page, type PageList } from './types';

type Slug = Page['slug'];

function Runs({ runs }: { runs: Run[] }) {
  return runs.map((r, i) =>
    r.href ? <a key={i} href={r.href} target="_blank" rel="noreferrer noopener" className="text-ember underline">{r.text}</a> : r.bold ? <strong key={i}>{r.text}</strong> : <Fragment key={i}>{r.text}</Fragment>,
  );
}

function BlockView({ b }: { b: Block }) {
  if ('items' in b) {
    const items = b.items.map((it, k) => <li key={k}><Runs runs={it} /></li>);
    return b.kind === 'ul' ? <ul className="flex list-disc flex-col gap-s4 ps-s24">{items}</ul> : <ol className="flex list-decimal flex-col gap-s4 ps-s24">{items}</ol>;
  }
  if (b.kind === 'h1') return <h3 className="text-h2"><Runs runs={b.runs} /></h3>;
  if (b.kind === 'h2' || b.kind === 'h3') return <h4 className="text-h3"><Runs runs={b.runs} /></h4>;
  return <p><Runs runs={b.runs} /></p>;
}

/** The page as the app shows it (headings, paragraphs, lists, bold, links): built from text runs, never HTML. */
export function Preview({ md, dir }: { md: string; dir: 'rtl' | 'ltr' }) {
  const blocks = useMemo(() => blocksOf(md), [md]);
  return <div dir={dir} className="flex flex-col gap-s12 text-body-m text-ink">{blocks.map((b, i) => <BlockView key={i} b={b} />)}</div>;
}

/**
 * CMS-DSH-1: «الصفحات» (no Figma frame: built from the design system in the marketing pages' pattern). The terms,
 * privacy, FAQ and about pages in Arabic and English markdown, each with its preview; a save is a new version. A page not
 * written yet opens on the website in the app. Behind `features.content`.
 */
export function Pages() {
  const t = useTranslations('content.pages');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [slug, setSlug] = useState<Slug>('terms');
  const [data, setData] = useState<Page[] | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [draft, setDraft] = useState<{ contentAr: string; contentEn: string }>({ contentAr: '', contentEn: '' });
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [errors, setErrors] = useState<{ contentAr?: string; contentEn?: string }>({});
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setData('loading');
    try {
      setData((await panelFetch<PageList>('admin', '/api/admin/content/pages')).items);
    } catch (e) {
      setData(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);
  const page = Array.isArray(data) ? data.find((p) => p.slug === slug) : undefined;
  useEffect(() => {
    setDraft({ contentAr: page?.contentAr ?? '', contentEn: page?.contentEn ?? '' });
    setErrors({});
  }, [page, slug]);
  const dirty = draft.contentAr !== (page?.contentAr ?? '') || draft.contentEn !== (page?.contentEn ?? '');

  async function save() {
    const e = { ...(!draft.contentAr.trim() && { contentAr: t('required') }), ...(!draft.contentEn.trim() && { contentEn: t('required') }) };
    setErrors(e);
    if (Object.keys(e).length) return setLang(e.contentAr ? 'ar' : 'en');
    setBusy(true);
    try {
      const saved = await panelFetch<Page>('admin', `/api/admin/content/pages/${slug}`, { method: 'PUT', body: JSON.stringify(draft) });
      setData((d) => (Array.isArray(d) ? [...d.filter((p) => p.slug !== slug), saved] : d));
      toast('success', t('saved', { version: saved.version }));
    } catch {
      toast('error', t('failed'));
    } finally {
      setBusy(false);
    }
  }

  const key = lang === 'ar' ? 'contentAr' : 'contentEn';
  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} actions={Array.isArray(data) && <Button loading={busy} disabled={!dirty} onClick={() => void save()}>{t('save')}</Button>} />
      <MarketingTabs current="pages" />
      {data === 'loading' ? (
        <PanelLoading />
      ) : data === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : data === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={t('error')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-s24 lg:grid-cols-[240px_minmax(0,1fr)]">
          <nav aria-label={t('list')} className="flex flex-col gap-s4 rounded-md border border-line bg-paper p-s8 max-lg:flex-row max-lg:overflow-x-auto">
            {SLUGS.map((s) => {
              const p = data.find((x) => x.slug === s);
              return (
                <button key={s} type="button" aria-current={s === slug ? 'page' : undefined} onClick={() => (dirty && s !== slug && !window.confirm(t('discard')) ? null : setSlug(s))} className={cn('flex shrink-0 flex-col items-start gap-s4 rounded-sm px-s12 py-s8 text-start', s === slug ? 'bg-sand text-ink' : 'text-ink-2')}>
                  <span className="text-label-m">{t(`slugs.${s}`)}</span>
                  <span className="text-caption">{p ? t('version', { version: p.version }) : t('notWritten')}</span>
                </button>
              );
            })}
          </nav>
          <section aria-label={t(`slugs.${slug}`)} className="flex min-w-0 flex-col gap-s16 rounded-md border border-line bg-paper p-s20">
            <p className="text-caption text-ink-2">{page ? t('updated', { at: `${dayOf(page.updatedAt, locale)} ${timeOf(page.updatedAt, locale)}`, version: page.version }) : t(slug === 'faq' || slug === 'about' ? 'notWrittenHidden' : 'notWrittenBody')}</p>
            <div role="group" aria-label={t('language')} className="flex gap-s8">
              {(['ar', 'en'] as const).map((l) => (
                <Button key={l} size="S" variant={lang === l ? 'primary' : 'secondary'} aria-pressed={lang === l} onClick={() => setLang(l)}>{t(`languages.${l}`)}</Button>
              ))}
            </div>
            <div className="grid gap-s16 xl:grid-cols-2">
              <FormField label={t(`editor.${lang}`)} hint={t('hint', { max: PAGE_MAX.toLocaleString(locale === 'en' ? 'en' : 'ar-SA-u-nu-latn') })} error={errors[key]}>
                {({ id, describedBy, invalid }) => (
                  <textarea
                    id={id}
                    dir={lang === 'ar' ? 'rtl' : 'ltr'}
                    rows={18}
                    maxLength={PAGE_MAX}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                    value={draft[key]}
                    onChange={(e) => (setDraft((x) => ({ ...x, [key]: e.target.value })), setErrors((x) => ({ ...x, [key]: undefined })))}
                    className={cn(fieldClass(invalid), 'h-auto py-s12 font-mono text-body-m')}
                  />
                )}
              </FormField>
              <section aria-label={t('preview')} className="flex min-w-0 flex-col gap-s8">
                <h2 className="text-label-m text-ink-2">{t('preview')}</h2>
                <div className="min-h-40 rounded-sm border border-line bg-bg p-s16">
                  {draft[key].trim() ? <Preview md={draft[key]} dir={lang === 'ar' ? 'rtl' : 'ltr'} /> : <p className="text-body-m text-ink-2">{t('empty')}</p>}
                </div>
              </section>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
