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

describe('ApproveProductUseCase', () => {
  it('publishes a product under review, audited', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const draft = await vendorDraft(kit);
    const submitted = await kit.submitProduct.execute({
      vendorId: VENDOR,
      productId: draft.product.id,
    });

    const view = await kit.approveProduct.execute({
      reviewerId: ADMIN,
      productId: draft.product.id,
      reviewedSubmittedAt: submitted.product.submittedAt as Date,
    });

    expect(view.product).toMatchObject({ status: 'published' });
    expect(view.product.publishedAt).toEqual(expect.any(Date));
    expect(view.product.reviewedAt).toEqual(expect.any(Date));
    expect(kit.audit.rows).toEqual([
      {
        actorId: ADMIN,
        action: 'catalog.product.approved',
        entity: 'product',
        entityId: draft.product.id,
      },
    ]);
  });

  it('refuses a draft (not submitted) and a second approval with PRODUCT_NOT_EDITABLE', async () => {
    const kit = buildCatalogUseCases();
    seedCatalog(kit);
    const draft = await vendorDraft(kit);
    let reviewed = NEVER_SUBMITTED;
    const approve = () =>
      kit.approveProduct.execute({
        reviewerId: ADMIN,
        productId: draft.product.id,
        reviewedSubmittedAt: reviewed,
      });

    await expect(approve()).rejects.toMatchObject({
      code: ErrorCode.PRODUCT_NOT_EDITABLE,
      details: { status: 'draft' },
    });
    const submitted = await kit.submitProduct.execute({
      vendorId: VENDOR,
      productId: draft.product.id,
    });
    reviewed = submitted.product.submittedAt as Date;
    await approve();
    await expect(approve()).rejects.toMatchObject({
      code: ErrorCode.PRODUCT_NOT_EDITABLE,
      details: { status: 'published' },
    });
    expect(kit.audit.rows).toHaveLength(1);
  });

  it('answers NOT_FOUND for an unknown product', async () => {
    const kit = buildCatalogUseCases();

    await expect(
      kit.approveProduct.execute({
        reviewerId: ADMIN,
        productId: UNKNOWN,
        reviewedSubmittedAt: NEVER_SUBMITTED,
      }),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
  });

  it.skip('refuses an approval of an earlier submission: rejected, edited, submitted again; the product stays under review', async () => {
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
    const second = await kit.submitProduct.execute({
      vendorId: VENDOR,
      productId: draft.product.id,
    });
    const audited = kit.audit.rows.length;

    await expect(
      kit.approveProduct.execute({
        reviewerId: ADMIN,
        productId: draft.product.id,
        reviewedSubmittedAt: reviewedFirst,
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.PRODUCT_CHANGE_REQUEST_SUPERSEDED,
    });
    expect(kit.audit.rows).toHaveLength(audited);
    const view = await kit.approveProduct.execute({
      reviewerId: ADMIN,
      productId: draft.product.id,
      reviewedSubmittedAt: second.product.submittedAt as Date,
    });
    expect(view.product.status).toBe('published');
  });
});
