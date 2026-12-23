# Content: banners, pop-ups and static pages

What the marketing team shows in the app without a release (CMS-API-1, #162): the home banners, the pop-ups shown when the app opens, and the static pages (terms, privacy, FAQ, about). Everything here is behind the `content` feature flag (`GET /v1/public/settings/client` → `features.content`); while it is off every route answers `FEATURE_DISABLED`: hide the banner row and pop-ups, and open the static pages on the website as today (`sitePage` in the app: `https://jazla-sa.com/<lang>/<page>/`).

## Customer app

**Home banners.** `GET /v1/public/cms/banners` (no sign-in) gives `{ items: [{ id, imageArUrl, imageEnUrl, phoneImageArUrl, phoneImageEnUrl, link }] }`, in display order. Show `imageArUrl` or `imageEnUrl` by language; `phoneImageArUrl` and `phoneImageEnUrl` are optional 4:3 designs for narrow screens (null: use the wide one); empty `items`: hide the row. Only banners showing now are returned: switched on, and now between `startsAt` and `endsAt`. A scheduled banner appears and disappears on its time on the next request; the API does not cache it.

**What a tap opens (`link`).** Null: nothing. Otherwise `{ kind, id, url }`:

| `kind` | Opens | Field |
|---|---|---|
| `product`, `category`, `store` | that product, category or store page (it may have been removed since: show the usual not-found screen) | `id` |
| `url` | the https web page, in the in-app browser | `url` |
| `occasions`, `visits`, `feed` | the app's own screen | none |

**Pop-ups.** On opening the app:

- **Signed in:** `GET /v1/customer/cms/popups` gives the pop-ups due for this customer, newest first. Show the first one, then `POST /v1/customer/cms/popups/{id}/seen` (204; `NOT_FOUND` for a pop-up not offered to this customer). The API applies `frequency` and `audience`: a `once` pop-up the customer saw never comes back, a `daily` one not again the same Riyadh day, an `every_open` one comes every time; `audience: new` pop-ups go only to customers who have not placed an order yet.
- **Signed out:** `GET /v1/public/cms/popups` gives every live pop-up (a guest counts as new). Keep on the device which pop-up you showed and when, and apply its `frequency` the same way.

Each item: `{ id, titleAr, titleEn, bodyAr, bodyEn, imageUrl, link, frequency }` (`imageUrl` null: text only; `link` as for banners: the button; null: the button only closes).

**Static pages.** `GET /v1/public/pages/{slug}`, `slug` one of `terms`, `privacy`, `faq`, `about`, gives `{ slug, contentAr, contentEn, version, updatedAt }`: render the markdown of the app's language. `NOT_FOUND` until the admin writes the page: open the website page as today. The 1.0 app reads terms and privacy only from the website and calls no route here, so turning `content` on changes nothing for it. `version` grows with each save.

## Admin dashboard (area `marketing`)

All under the admin content routes (`/v1/admin/cms/banners`, `/v1/admin/cms/popups`, `/v1/admin/cms/pages`), audited, with the `marketing` permission.

- **Banners:** `GET banners` (every banner, lowest `sortOrder` first, with `isLive`), `POST banners`, `PATCH banners/{id}` (only the fields sent; null clears `phoneImageArId`, `phoneImageEnId`, `link`, `startsAt`, `endsAt`), `DELETE banners/{id}` (204). Upload each image first as purpose `cms.image` (jpeg, png or webp, up to 2 MiB; [uploads.md](uploads.md)): one Arabic, one English, and optionally one of each for phones (`phoneImageArId`, `phoneImageEnId`, 1080×810).
- **Pop-ups:** `GET popups` (newest first, with `isLive`), `POST popups`, `PATCH popups/{id}` (null also clears `imageId`), `DELETE popups/{id}`. `frequency` `once` (default), `daily` or `every_open`; `audience` `all` (default) or `new`.
- **Link picker:** `GET link-targets?type=product|category|store&q=` gives `{ items: [{ id, name: { ar, en }, vendorName }] }`, at most 20, not paged: what a customer can open, whose name contains `q` (`vendorName` is a product's store, null otherwise). It answers by the same rule as the `link.id` check, so a picked item is always accepted; use it instead of the catalog and vendor admin routes, which a `marketing`-only role cannot read. `type` is the `link.kind` you send. To show the links already saved, send `ids` instead (comma-separated, up to 50): you get the names of those whatever their state now (a suspended store, an unpublished or unavailable product, an inactive category), so an existing link never shows without a name; unknown ids are left out. The search also leaves out a published product that is out of stock, which a link still accepts (the customer can open its page, shown as unavailable).
- **Pages:** `GET pages` (the ones written so far), `PUT pages/{slug}` with `{ contentAr, contentEn }` (markdown, up to 50,000 characters each).

**Scheduling.** `startsAt` and `endsAt` are UTC instants; the dashboard enters and shows them in Riyadh time (UTC+3). Null `startsAt`: from now; null `endsAt`: until switched off. `isActive: false` hides one whatever its dates.

**Errors.** `VALIDATION_FAILED` with `details[].field`: `link.id` or `link.url` (`requiredForKind` / `notAllowedForKind`) when they do not fit `link.kind`, `link.id` (`notFound`) when the product, category or store does not exist or a customer cannot open it, and `endsAt` (`afterStartsAt`) when it is not after `startsAt`. `MEDIA_NOT_FOUND` for an image that is not a `cms.image` upload, `MEDIA_NOT_READY` for one not confirmed (both with `details.mediaId`). `NOT_FOUND` for an unknown banner or pop-up.
