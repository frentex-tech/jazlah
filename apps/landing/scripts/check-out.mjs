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
    "products/",
    "privacy/",
    "terms/",
    "delete-account/",
    "contact/",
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
    // One static product page per language (the product comes from ?id=), kept out of search results and the sitemap.
    const item = await read(`${lang}/products/item/index.html`);
    assert.match(
      item,
      /<meta name="robots" content="noindex/,
      `${lang}/products/item/: noindex`,
    );
    // The site shows the catalog; ordering is in the app only.
    for (const page of ["products/", "products/item/"])
      assert.doesNotMatch(
        await read(`${lang}/${page}index.html`),
        /checkout|السلة|أضف إلى/i,
        `${lang}/${page}: no cart`,
      );
  }
  assert.match(
    await read("index.html"),
    /url=\/ar\//,
    "root redirects to /ar/",
  );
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
