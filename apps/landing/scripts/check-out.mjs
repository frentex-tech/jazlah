// Verify the production standalone server before building the gallery.
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { once } from "node:events";
const child = spawn(process.execPath, ["scripts/standalone.mjs"], {
  env: { ...process.env, HOSTNAME: "127.0.0.1", PORT: "3002" },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await Promise.race([
    new Promise((resolve) =>
      child.stdout.on("data", (b) => {
        if (b.toString().includes("Ready in")) resolve();
      }),
    ),
    once(child, "exit").then(() => {
      throw Error("server exited");
    }),
  ]);
  const get = (p) => fetch("http://127.0.0.1:3002/" + p, { redirect: "error" });
  async function read(p) {
    const r = await get(p.replace(/index.html$/, ""));
    assert.equal(r.status, 200, p);
    return r.text();
  }
  assert.equal((await get("ar/_gallery/")).status, 404);
  assert.equal((await get("health/")).status, 200);
  const pages = [
    "",
    "about/",
    "products/",
    "stores/",
    "privacy/",
    "terms/",
    "delete-account/",
    "contact/",
    "faq/",
    "partners/",
  ];

  for (const lang of ["ar", "en"]) {
    for (const page of pages) {
      const path = `${lang}/${page}`;

      const html = await read(`${path}index.html`);
      assert.match(
        html,
        new RegExp(
          `<html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"`,
        ),
        `${path}: lang/dir`,
      );
      assert.ok(
        html.includes(
          `<link rel="canonical" href="https://jazla-sa.com/${path}"`,
        ),
        `${path}: canonical`,
      );
      for (const alt of ["ar", "en", "x-default"])
        assert.ok(
          html.includes(`hrefLang="${alt}"`),
          `${path}: hreflang ${alt}`,
        );
      assert.equal(
        (html.match(/<h1[\s>]/g) ?? []).length,
        1,
        `${path}: one h1`,
      );
      assert.doesNotMatch(
        html,
        /الرياض|Riyadh|24\/7/,
        `${path}: wrong coverage or claim`,
      );
    }
    // Private routes are kept out of search results.
    for (const privatePath of ["cart/", "checkout/", "orders/", "track/", "notifications/", "account/", "login/", "signup/"]) {
      const pageHtml = await read(`${lang}/${privatePath}index.html`);
      assert.match(
        pageHtml,
        /<meta name="robots" content="noindex/,
        `${lang}/${privatePath}: noindex`,
      );
    }
    const legacy = await fetch(`http://127.0.0.1:3002/${lang}/products/item/`, { redirect: "manual" });
    assert.ok(legacy.status === 301 || legacy.status === 308, `${lang}/products/item/ redirects`);
  }
  const rootRes = await fetch("http://127.0.0.1:3002/", { redirect: "manual" });
  assert.ok(rootRes.status === 301 || rootRes.status === 308, "root redirects permanently");
  assert.match(rootRes.headers.get("location") ?? "", /\/ar\/$/, "root redirects to /ar/");
  const sitemap = await read("sitemap.xml");
  assert.equal(
    (sitemap.match(/<loc>/g) ?? []).length,
    pages.length * 2,
    "sitemap lists every page",
  );
  assert.match(
    await read("robots.txt"),
    /Sitemap: https:\/\/jazla-sa.com\/sitemap.xml/,
  );
  console.log("landing runtime ok");
} finally {
  child.kill();
}
