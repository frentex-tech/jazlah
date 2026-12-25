import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { contact } from "../src/content/contact";

const EMAIL = "info@jazla-sa.com";

async function open(page: Page, path: string, support: { whatsapp: string | null; phone: string | null }) {
  await page.route("**/bff/settings/client/**", (route) => route.fulfill({ json: { features: {}, support } }));
  await page.goto(path);
}

test("the corner button opens every way to reach support, and closes with Escape", async ({ page }) => {
  await open(page, "/ar/faq/", { whatsapp: "+966 50 000 0000", phone: "+966 50 000 0001" });
  const t = contact.ar;
  const corner = page.getByRole("complementary", { name: t.button.open });
  await corner.getByRole("button", { name: t.button.open }).click();
  await expect(corner.getByRole("link", { name: t.channels.whatsapp })).toHaveAttribute("href", "https://wa.me/966500000000");
  await expect(corner.getByRole("link", { name: t.channels.phone })).toHaveAttribute("href", "tel:+966500000001");
  await expect(corner.getByRole("link", { name: t.channels.email })).toHaveAttribute("href", `mailto:${EMAIL}`);
  await expect(corner.getByRole("link", { name: t.button.page })).toHaveAttribute("href", "/ar/contact/");
  await page.keyboard.press("Escape");
  await expect(corner.getByRole("link")).toHaveCount(0);
  await expect(corner.getByRole("button", { name: t.button.open })).toBeFocused();
});

test("without saved numbers only the email and the contact page are offered", async ({ page }) => {
  await open(page, "/en/contact/", { whatsapp: null, phone: null });
  const t = contact.en;
  const corner = page.getByRole("complementary", { name: t.button.open });
  await corner.getByRole("button", { name: t.button.open }).click();
  await expect(corner.getByRole("link")).toHaveCount(2);
  await expect(page.locator(".contact-row")).toHaveCount(1);
});

for (const lang of ["ar", "en"] as const)
  test(`${lang}: the text pages list their contents and pass axe`, async ({ page }) => {
    await open(page, `/${lang}/terms/`, { whatsapp: null, phone: null });
    const links = page.locator(".toc-side .toc a");
    expect(await links.count()).toBeGreaterThan(5);
    for (const href of await links.evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? "")))
      await expect(page.locator(`article h2${href}`)).toHaveCount(1);
    for (const path of ["terms", "contact", "delete-account", "about"]) {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/${lang}/${path}/`);
      expect((await new AxeBuilder({ page }).include("main").include(".contact-corner").analyze()).violations).toEqual([]);
    }
  });
