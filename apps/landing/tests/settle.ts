import type { Page } from "@playwright/test";

/** Waits until fonts and every photo, lazy ones included, are painted, so a screenshot cannot miss one. */
export async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images, async (img) => {
        img.decoding = "sync";
        img.loading = "eager";
        if (!img.complete)
          await new Promise((done) => {
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
          });
        await img.decode().catch(() => {});
      }),
    );
    // The footer shows the current year; the baselines were taken in 2026.
    // React puts the real year back while it starts up, so wait until it owns the text.
    const years = Array.from(
      document.querySelectorAll(".footer-ground p"),
      (line) => Array.from(line.childNodes),
    )
      .flat()
      .filter((node) => /^20\d\d$/.test(node.nodeValue ?? ""));
    for (const year of years) {
      while (!Object.keys(year).some((key) => key.startsWith("__reactFiber")))
        await new Promise((done) => requestAnimationFrame(done));
      year.nodeValue = "2026";
    }
    // Two frames: one to lay the photos out, one to paint them.
    await new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(done)),
    );
  });
}
