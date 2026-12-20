import type { NextRequest } from 'next/server';
import { adminCatalogBackend } from '@/features/catalog/backend';
import { ProofUploadSchema } from '@/features/charity/schema';
import { FreshnessUploadSchema } from '@/features/orders/schema';
import { z } from 'zod';
import { UploadSchema } from '@/features/catalog/schema';
import { StoryUploadSchema } from '@/features/stories/schema';
import { CmsUploadSchema } from '@/features/content/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// Upload ticket for a product or category image, freshness media, Sahm Al-Khair proof, a Jazlah story or a banner/pop-up image; docs/frontend/uploads.md.
export async function POST(req: NextRequest) {
  const body = z.union([UploadSchema, FreshnessUploadSchema, ProofUploadSchema, StoryUploadSchema, CmsUploadSchema]).safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) =>
    body.success ? await adminCatalogBackend().requestUpload(token, langOf(req), body.data) : invalidBody(body.error),
  );
}
