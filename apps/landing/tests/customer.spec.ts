import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { settle } from "./settle";
import { customer } from "../src/content/customer";
import {
  normalizePhone,
  destination,
} from "../src/features/customer/navigation";

test("Saudi numbers and localized destinations", () => {
  for (const v of ["٠٥١٢٣٤٥٦٧٨", "۵۱۲۳۴۵۶۷۸", "+966512345678"])
    expect(normalizePhone(v)).toBe("+966512345678");
  for (const v of ["051", "00966512345678", "0412345678"])
    expect(normalizePhone(v)).toBe("");
  for (const v of [
    "//outside.invalid",
    "https://outside.invalid",
    "/en/..//outside.invalid",
    "/en/%2foutside",
    "/en/login/",
    "/en/\\outside",
    "/ar/account/",
  ])
    expect(destination("en", v)).toBe("/en/account/");
  expect(destination("en", "/en/products/item/?id=abc#info")).toBe(
    "/en/products/item/?id=abc#info",
  );
  for (const p of [
    "/en/account/wallet/",
    "/en/account/points/",
    "/en/complaints/",
    "/en/complaints/abc/",
    "/en/orders/abc/complaint/",
    "/en/charity/",
    "/en/charity/abc/",
    "/en/charity/contributions/",
    "/en/charity/result/?contributionId=abc",
    "/en/stories/",
    "/en/stories/new/",
    "/en/stores/",
    "/en/stores/abc/",
  ])
    expect(destination("en", p)).toBe(p);
});

async function mockMap(page: Page) {
  await page.route("**/*.googleapis.com/**", (route) => route.abort());
  // Intercept the tile loader before navigation. Exercise real Leaflet events offline.
  await page.route("https://tile.openstreetmap.org/**", async (route) => {
    const tile = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "linen";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "honeydew";
      ctx.fillRect(4, 4, 56, 56);
      for (const step of [0, 64, 128, 192, 256]) {
        ctx.fillStyle = "white";
        ctx.fillRect(0, step - 4, 256, 8);
        ctx.fillRect(step - 4, 0, 8, 256);
      }
      return canvas.toDataURL().split(",")[1];
    });
    await route.fulfill({
      contentType: "image/png",
      body: Buffer.from(tile, "base64"),
    });
  });
  await page.addInitScript(() => {
    let host: HTMLElement;
    class MapView {
      constructor(node: HTMLElement) {
        host = node;
        node.dataset.map = "true";
        node.style.backgroundImage =
          "repeating-linear-gradient(30deg, transparent 0 38px, white 38px 44px),repeating-linear-gradient(115deg,transparent 0 65px,white 65px 72px)";
        node.style.display = "grid";
        node.style.placeItems = "center";
      }
      panTo() {}
      addListener(_: string, handler: (e: unknown) => void) {
        const click = (e: MouseEvent) =>
          handler({
            latLng: { lat: () => (e.offsetX < 100 ? 24 : 25), lng: () => 46 },
          });
        host.addEventListener("click", click);
        return { remove: () => host.removeEventListener("click", click) };
      }
    }
    class Pin {
      setMap() {}
      setPosition() {
        host.textContent = "📍";
      }
      addListener() {
        return { remove() {} };
      }
    }
    Object.assign(window, {
      google: {
        maps: {
          importLibrary: async () => {
            if (location.search.includes("fallback")) throw Error("fixture");
            return { Map: MapView, Marker: Pin };
          },
        },
      },
    });
  });
}

for (const lang of ["ar", "en"] as const)
  for (const width of [375, 768, 1024, 1440]) {
    const t = customer[lang],
      base = "/" + lang + "/";
    for (const flow of ["login", "addresses", "account", "fallback"])
      test(flow + " " + lang + " " + width, async ({ page }) => {
        test.setTimeout(180000);
        await page.setViewportSize({ width, height: 900 });
        await mockMap(page);
        await page.clock.setFixedTime(new Date("2026-12-17T08:00:00Z"));
        // Freeze countdown ticks only. React Query and the map debounce use timeouts.
        await page.addInitScript(() => {
          const interval = window.setInterval.bind(window);
          window.setInterval = ((
            fn: TimerHandler,
            ms?: number,
            ...args: unknown[]
          ) => {
            if (ms !== 1000 || typeof fn !== "function")
              return interval(fn, ms, ...args);
            const id = interval(fn, 3600000, ...args);
            window.addEventListener("advance-otp", () => fn(...args));
            return id;
          }) as typeof window.setInterval;
        });
        let signed = flow !== "login",
          dev = flow === "account",
          profileError = false;
        let release!: () => void;
        const pending = new Promise<void>((resolve) => {
          release = resolve;
        });
        const id = "00000000-0000-4000-8000-000000000001";
        let items: Record<string, unknown>[] = [];
        await page.route("**/bff/**", async (route) => {
          const req = route.request(),
            path = new URL(req.url()).pathname.slice(5, -1),
            body = req.postDataJSON() ?? {};
          const send = (json: unknown, status = 200) =>
            route.fulfill({
              json,
              status,
              headers: status === 429 ? { "Retry-After": "37" } : {},
            });
          if (path === "session")
            return send({ authenticated: signed, csrf: "fixture" });
          if (path === "me" && req.method() === "DELETE") {
            expect(new URL(req.url()).searchParams.get("reason")).toBe(
              "privacy",
            );
            signed = false;
            return route.fulfill({ status: 204 });
          }
          if (path === "me")
            return signed
              ? send({
                  userId: id,
                  phone: "+966512345678",
                  fullName: t.nameExample,
                  email: "",
                  marketingConsent: { granted: false },
                  profileComplete: true,
                })
              : send({ code: "SESSION_EXPIRED" }, 401);
          if (path === "auth/otp/request") {
            expect(body.phone).toBe("+966512345678");
            await pending;
            return send({
              resendAfterSeconds: 60,
              devCode: dev ? "123456" : undefined,
            });
          }
          if (path === "auth/otp/verify") {
            if (body.code === "111111")
              return send({ code: "OTP_INVALID" }, 401);
            if (body.code === "222222")
              return send({ code: "OTP_EXPIRED" }, 400);
            if (body.code === "333333")
              return send({ code: "RATE_LIMITED" }, 429);
            expect(body.code).toBe("123456");
            signed = true;
            return send({ csrf: "new", profileComplete: flow === "account" });
          }
          if (path === "profile")
            return profileError
              ? send({ code: "VALIDATION_FAILED", fields: ["email"] }, 400)
              : send(body);
          if (path === "auth/logout") {
            signed = false;
            return route.fulfill({ status: 204 });
          }
          if (path === "coverage/cities")
            return send({ cities: [lang === "ar" ? "الرياض" : "Riyadh", "جدة"] });
          if (path === "coverage/check")
            return send({
              covered: new URL(req.url()).searchParams.get("lat") === "24",
            });
          if (path === "addresses" && req.method() === "GET")
            return send({ items });
          if (path.startsWith("addresses")) {
            if (req.method() === "DELETE") items = [];
            else if (path.endsWith("/default")) items[0].isDefault = true;
            else
              items = [
                {
                  ...items[0],
                  ...body,
                  id,
                  isCovered: body.location.latitude === 24,
                },
              ];
            return send(items[0] ?? {});
          }
          return route.abort();
        });
        const button = (name: string) =>
          page.getByRole("button", { name, exact: true });
        const shot = async (state: string) => {
          await page.evaluate(() => window.scrollTo(0, 0));
          await settle(page);
          const file = ["phase4", lang, width, state].join("-") + ".png";
          const png = await page.screenshot({
            path: "screens/" + file,
            fullPage: true,
            animations: "disabled",
          });
          expect.soft(png).toMatchSnapshot([file], { maxDiffPixels: 0 });
          expect
            .soft(
              await page.evaluate(() => document.documentElement.scrollWidth),
            )
            .toBeLessThanOrEqual(width);
          const { violations } = await new AxeBuilder({ page }).analyze();
          expect
            .soft(
              violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
              state,
            )
            .toEqual([]);
        };
        if (flow === "account") release();
        if (flow === "login") {
          await page.goto(base + "account/addresses/");
          await expect(page).toHaveURL(/login\/\?next=/);
          await expect(button(t.send)).toBeVisible();
          await expect(page.locator("main [role=alert]")).toHaveCount(0);
          await shot("phone");
          await page.locator("main input").first().focus();
          await page.keyboard.press("Tab");
          await expect(button(t.send)).toBeFocused();
          await expect(page.locator("main [role=alert]")).toHaveText(
            t.required,
          );
          await shot("required");
          const input = page.locator("main input").first();
          await input.fill("05");
          await button(t.send).click();
          await expect(page.getByText(t.invalidPhone)).toBeVisible();
          await input.focus();
          await shot("invalid");
          await input.fill("٠٥١٢٣٤٥٦٧٨");
          await button(t.send).click();
          await expect(button(t.send)).toBeDisabled();
          await shot("sending");
          release();
          await expect(button(t.verify)).toBeVisible();
          await expect(page.getByRole("dialog")).toHaveCount(0);
          await shot("otp");
          await expect(
            page.getByRole("button", { name: t.resend, exact: false }),
          ).toBeDisabled();
          for (const [code, label, state] of [
            ["111111", t.wrong, "wrong"],
            ["222222", t.expired, "expired"],
            ["333333", t.wait.replace("X", "37"), "429"],
          ]) {
            await input.fill(code);
            await button(t.verify).click();
            await expect(page.getByText(label)).toBeVisible();
            await shot(state);
          }
          dev = true;
          await page.evaluate(() => {
            for (let i = 0; i < 61; i++)
              window.dispatchEvent(new Event("advance-otp"));
          });
          await expect(button(t.resend)).toBeEnabled();
          await shot("resend");
          await button(t.resend).click();
          await expect(button(t.use)).toBeVisible();
          await shot("dev");
          await button(t.use).click();
          await expect(input).toHaveValue("123456");
          await button(t.verify).click();
          await expect(page.getByText(t.complete)).toBeVisible();
          if (width < 1024) await page.getByTestId("menu-open").click();
          await expect(
            page
              .locator("header summary:visible")
              .filter({ hasText: t.account }),
          ).toBeVisible();
          if (width < 1024) await page.keyboard.press("Escape");
          await shot("complete");
          await input.fill(t.nameExample);
          await button(t.save).click();
          await expect(page).toHaveURL(
            new RegExp(base + "account/addresses/$"),
          );
          await expect(button(t.add)).toBeVisible();
          return;
        }
        if (flow === "addresses") {
          await page.goto(base + "account/addresses/");
          await expect(button(t.add)).toBeVisible();
          await shot("empty");
          await button(t.add).click();
          const map = page.locator("[data-map]");
          await expect(page.locator("[data-provider=google]")).toBeVisible();
          await expect(
            page.locator("[name=latitude],[name=longitude]"),
          ).toHaveCount(0);
          for (const [x, label, state] of [
            [40, t.inside, "inside"],
            [160, t.outside, "outside"],
          ] as const) {
            await map.click({ position: { x, y: 50 } });

            await expect(page.getByText(label, { exact: true })).toBeVisible();
            await shot(state);
          }
          await page.locator('[name="label"]').fill(t.home);
          await page.locator('[name="district"]').fill(t.districtExample);
          await button(t.save).click();
          await expect(button(t.set)).toBeVisible();
          await button(t.set).click();
          await expect(
            page.getByText(t.default, { exact: true }),
          ).toBeVisible();
          await shot("list");
          await button(t.edit).click();
          await expect(button(t.save)).toBeEnabled();
          await shot("edit");

          await page.locator('[name="street"]').fill(t.streetExample);
          await button(t.save).click();
          await expect(
            page.getByText(t.streetExample, { exact: false }),
          ).toBeVisible();
          await button(t.remove).click();
          await expect(page.getByRole("dialog")).toBeVisible();
          await shot("remove");
          await page
            .getByRole("dialog")
            .getByRole("button", { name: t.remove })
            .click();
          await expect(button(t.add)).toBeVisible();
          return;
        }
        if (flow === "fallback") {
          await page.goto(base + "account/addresses/?fallback");
          await button(t.add).click();
          const osm = page.locator("[data-provider=osm]");
          await expect(osm).toBeVisible();
          await expect(page.getByText(t.attribution)).toBeVisible();
          await expect(
            page.locator("[name=latitude],[name=longitude]"),
          ).toHaveCount(0);
          await expect(
            osm.locator(".leaflet-tile-loaded").first(),
          ).toBeVisible();
          await osm.click({ position: { x: 125, y: 130 } });
          await expect(
            page.getByText(t.outside, { exact: true }),
          ).toBeVisible();
          await expect(osm.locator(".leaflet-marker-icon")).toBeVisible();
          await shot("fallback");
          await page.evaluate(() =>
            Object.defineProperty(navigator, "geolocation", {
              configurable: true,
              value: {
                getCurrentPosition: (_: unknown, deny: () => void) => deny(),
              },
            }),
          );
          await button(t.gps).click();
          await expect(page.getByText(t.denied)).toBeVisible();
          await shot("denied");
          await page.evaluate(() =>
            Object.defineProperty(navigator, "geolocation", {
              configurable: true,
              value: {
                getCurrentPosition: (success: (p: unknown) => void) =>
                  success({ coords: { latitude: 24, longitude: 46 } }),
              },
            }),
          );
          await button(t.gps).click();
          await expect(page.getByText(t.inside, { exact: true })).toBeVisible();
          await button(t.save).click();
          await expect(page.locator("main [role=alert]")).toHaveCount(2);
          await shot("address-required");
          await page.locator('[name="label"]').fill(t.home);
          await page.locator('[name="district"]').fill(t.districtExample);
          await button(t.save).click();
          await expect(button(t.edit)).toBeVisible();
          // A city alone moves the map. It must not look like a chosen place.
          await button(t.add).click();
          await expect(page.getByText(t.pinNeeded)).toHaveCount(0);
          await page.getByRole("combobox").click();
          await page.getByRole("option", { name: "جدة" }).click();
          await expect(page.getByText(t.pinNeeded)).toBeVisible();
          await expect(osm.locator(".leaflet-marker-icon")).toHaveCount(0);
          await expect(button(t.save)).toBeDisabled();
          await osm.click({ position: { x: 125, y: 130 } });
          await expect(osm.locator(".leaflet-marker-icon")).toBeVisible();
          await expect(page.getByText(t.pinNeeded)).toHaveCount(0);
          return;
        }
        await page.goto(base + "account/");
        await expect(button(t.save)).toBeVisible();
        await shot("account");
        profileError = true;
        await page.locator('[name="email"]').fill("sara@example.com");
        await button(t.save).click();
        await expect(page.locator('[name="email"]')).toHaveAttribute(
          "aria-invalid",
          "true",
        );
        await shot("profile-error");
        await button(t.deleteAccount).click();
        await expect(button(t.forever)).toBeVisible();
        await shot("delete");
        const sheet = page.getByRole("dialog");
        await sheet.getByRole("combobox").click();
        await sheet.getByRole("option", { name: t.reasons.privacy }).click();
        await expect(page.locator('[name="reason"]')).toHaveValue("privacy");
        await button(t.forever).click();
        await expect(button(t.send)).toBeVisible();
        await shot("reauth");
        await button(t.send).click();
        await button(t.use).click();
        await button(t.verify).click();
        await expect(page).toHaveURL(new RegExp(base + "login/$"));
        expect(signed).toBe(false);
        signed = true;
        await page.goto(base + "account/");
        await button(t.logout).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await shot("logout");
        await page
          .getByRole("dialog")
          .getByRole("button", { name: t.logout })
          .click();
        await expect(page).toHaveURL(new RegExp(base + "login/$"));
        // The message is drawn by the browser, so the new page answers clicks once it shows.
        await expect(page.getByText(t.signedOut, { exact: true })).toBeVisible();
        if (width < 1024) await page.getByTestId("menu-open").click();
        await expect(
          page.locator("header").getByText(t.login, { exact: true }).filter({ visible: true }),
        ).toBeVisible();
        await page.goto(base + "account/");
        await expect(page).toHaveURL(/login\/\?next=/);
      });
  }
