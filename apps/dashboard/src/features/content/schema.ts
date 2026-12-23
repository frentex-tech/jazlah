import { z } from 'zod';
import { AUDIENCES, BODY_MAX, CMS_IMAGES, FREQUENCIES, LINK_KINDS, PAGE_MAX, SLUGS, TITLE_MAX, type BannerInput, type BannerPatch, type PageInput, type PopupInput, type PopupPatch } from './types';

// What the content routes accept, checked before the API is called (the API checks again, with the link and window rules).
const instant = z.iso.datetime({ offset: true });
const link = z.object({ kind: z.enum(LINK_KINDS), id: z.uuid().optional(), url: z.url({ protocol: /^https$/ }).max(2000).optional() }).nullish();
const window = { startsAt: instant.nullish(), endsAt: instant.nullish() };
export const BannerSchema = z.strictObject({ imageArId: z.uuid(), imageEnId: z.uuid(), phoneImageArId: z.uuid().nullish(), phoneImageEnId: z.uuid().nullish(), link, ...window, sortOrder: z.int().min(0).max(10_000), isActive: z.boolean() }) satisfies z.ZodType<BannerInput, unknown>;
export const BannerPatchSchema = BannerSchema.partial().extend({ sortOrder: z.int().min(0).max(10_000), isActive: z.boolean() }) satisfies z.ZodType<BannerPatch, unknown>;
const text = (max: number) => z.string().trim().min(1).max(max);
export const PopupSchema = z.strictObject({
  titleAr: text(TITLE_MAX), titleEn: text(TITLE_MAX), bodyAr: text(BODY_MAX), bodyEn: text(BODY_MAX), imageId: z.uuid().nullish(), link,
  frequency: z.enum(FREQUENCIES).optional(), audience: z.enum(AUDIENCES).optional(), ...window, isActive: z.boolean(),
}) satisfies z.ZodType<PopupInput, unknown>;
export const PopupPatchSchema = PopupSchema.partial().extend({ isActive: z.boolean() }) satisfies z.ZodType<PopupPatch, unknown>;
export const PageSchema = z.strictObject({ contentAr: text(PAGE_MAX), contentEn: text(PAGE_MAX) }) satisfies z.ZodType<PageInput, unknown>;
export const SlugSchema = z.enum(SLUGS);
/** The upload ticket of a banner or pop-up image (`cms.image`, docs/frontend/uploads.md). */
export const CmsUploadSchema = z.object({ purpose: z.literal('cms.image'), contentType: z.enum(CMS_IMAGES), fileName: z.string().max(255).optional() });
