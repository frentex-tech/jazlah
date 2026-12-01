import { ErrorCode } from '@common/errors/error-code.enum';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import {
  ADMIN,
  UNKNOWN,
  VENDOR,
  seedCatalog,
  vendorDraft,
} from './catalog-test-data.fake';

const NEVER_SUBMITTED = new Date(0);

describe('RejectProductUseCase', () => {
  it('rejects a product under review with a reason the vendor sees, audited', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const draft = await vendorDraft(kit);
    const submitted = await kit.submitProduct.execute({
      vendorId: VENDOR,
      productId: draft.product.id,
    });

    const view = await kit.rejectProduct.execute({
      reviewerId: ADMIN,
      productId: draft.product.id,
      reviewedSubmittedAt: submitted.product.submittedAt as Date,
      reason: 'The photo is blurry',
    });

    expect(view.product).toMatchObject({
      status: 'rejected',
      rejectionReason: 'The photo is blurry',
    });
    expect(kit.audit.rows).toEqual([
      expect.objectContaining({ action: 'catalog.product.rejected' }),
    ]);
  });

  it('refuses a product not under review with PRODUCT_NOT_EDITABLE, and NOT_FOUND for an unknown one', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const draft = await vendorDraft(kit);

    await expect(
      kit.rejectProduct.execute({
        reviewerId: ADMIN,
        productId: draft.product.id,
        reviewedSubmittedAt: NEVER_SUBMITTED,
        reason: 'r',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.PRODUCT_NOT_EDITABLE,
      details: { status: 'draft' },
    });
    await expect(
      kit.rejectProduct.execute({
        reviewerId: ADMIN,
        productId: UNKNOWN,
        reviewedSubmittedAt: NEVER_SUBMITTED,
        reason: 'r',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(kit.audit.rows).toEqual([]);
  });

  it.skip('refuses a rejection written about an earlier submission; the product stays under review', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const draft = await vendorDraft(kit);
    const first = await kit.submitProduct.execute({
      vendorId: VENDOR,
      productId: draft.product.id,
    });
    const reviewedFirst = first.product.submittedAt as Date;
    await kit.rejectProduct.execute({
      reviewerId: ADMIN,
      productId: draft.product.id,
      reviewedSubmittedAt: reviewedFirst,
      reason: 'Blurry',
    });
    await kit.submitProduct.execute({
      vendorId: VENDOR,
      productId: draft.product.id,
    });
    const audited = kit.audit.rows.length;

    await expect(
      kit.rejectProduct.execute({
        reviewerId: ADMIN,
        productId: draft.product.id,
        reviewedSubmittedAt: reviewedFirst,
        reason: 'Still blurry',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.PRODUCT_CHANGE_REQUEST_SUPERSEDED,
    });
    expect(kit.audit.rows).toHaveLength(audited);
  });
});
