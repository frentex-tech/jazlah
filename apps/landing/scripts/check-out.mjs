// Self-check of the static export (run after `pnpm build`): every page exists in both languages with the right
// lang/dir, canonical and hreflang, the root redirects to /ar/, and no wrong coverage claim slipped in.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const out = new URL('../out/', import.meta.url);
const read = (p) => readFileSync(new URL(p, out), 'utf8');
const pages = ['', 'products/', 'privacy/', 'terms/', 'delete-account/', 'contact/'];

for (const lang of ['ar', 'en']) {
  for (const page of pages) {
    const path = `${lang}/${page}`;
    assert.ok(existsSync(new URL(`${path}index.html`, out)), `missing ${path}index.html`);
    const html = read(`${path}index.html`);
    assert.match(html, new RegExp(`<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`), `${path}: lang/dir`);
    assert.ok(html.includes(`<link rel="canonical" href="https://jazla-sa.com/${path}"`), `${path}: canonical`);
    for (const alt of ['ar', 'en', 'x-default']) assert.ok(html.includes(`hrefLang="${alt}"`), `${path}: hreflang ${alt}`);
    assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${path}: one h1`);
    assert.doesNotMatch(html, /الرياض|Riyadh|24\/7/, `${path}: wrong coverage or claim`);
  }
  // One static product page per language (the product comes from ?id=), kept out of search results and the sitemap.
  const item = read(`${lang}/products/item/index.html`);
  assert.match(item, /<meta name="robots" content="noindex/, `${lang}/products/item/: noindex`);
  // The site shows the catalog; ordering is in the app only.
  for (const page of ['products/', 'products/item/']) assert.doesNotMatch(read(`${lang}/${page}index.html`), /checkout|السلة|أضف إلى/i, `${lang}/${page}: no cart`);
}
assert.match(read('index.html'), /url=\/ar\//, 'root redirects to /ar/');
const sitemap = read('sitemap.xml');
assert.equal((sitemap.match(/<loc>/g) ?? []).length, pages.length * 2, 'sitemap lists every page');
assert.match(read('robots.txt'), /Sitemap: https:\/\/jazla-sa.com\/sitemap.xml/);
console.log('landing export ok');
