import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { CATALOG_AUDIT } from '../domain/catalog-audit-actions.constants';
import {
  CATALOG_MEDIA,
  type CatalogMedia,
} from '../domain/ports/catalog-media.port';
import {
  CATALOG_VENDORS,
  type CatalogVendors,
} from '../domain/ports/catalog-vendors.port';
import {
  PRODUCT_CHANGE_REQUEST_REPOSITORY,
  type ProductChangeRequestRepository,
} from '../domain/ports/product-change-request.repository.port';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from '../domain/ports/product.repository.port';
import {
  REFERENCE_LIST_REPOSITORY,
  type ReferenceListRepository,
} from '../domain/ports/reference-list.repository.port';
import { Product } from '../domain/product.entity';
import type { ProductContentInput } from '../domain/product-content-input.type';
import { ProductChangeRequestReviewMachine } from '../domain/product-change-request-review.state-machine';
import { ProductStatusMachine } from '../domain/product-status.state-machine';
import {
  DISH_REPOSITORY,
  type DishRepository,
} from '../domain/ports/dish.repository.port';
import { assertAdhaEnabled } from './assert-adha-enabled';
import { assertDishesExist } from './assert-dishes-exist';
import { assertProductContent } from './assert-product-content';
import { lockWritableProduct } from './lock-writable-product';
import type { ProductView } from './product-view.type';
import type { ProductWriteScope } from './product-write-scope.type';
import { toProductView } from './to-product-view';

/**
 * Replaces a product's content (names, category, meat type, images, sizes, cuttings,
 * packagings, exclusions). By status:
 *
 * - under review: PRODUCT_NOT_EDITABLE;
 * - in every other status, existing sizes and cuttings must keep their live prices
 *   (Product.assertKeepsLivePrices): prices change through ChangeProductPrices;
 * - draft or rejected: saved at once (a rejected product stays rejected until submitted);
 * - published: the submission rules hold. A vendor's edit becomes a new pending change
 *   request (a pending one is closed as superseded: requests never change) while the
 *   live version stays; an admin's edit of a JAZLA product applies at once, audited.
 *
 * The order type (KIT-API-1): left out, the product keeps its own and its dish
 * (Product.withOrderType: older clients do not send it); otherwise it follows
 * Product.assertOrderType (`cooked` only for JAZLA, with a dish that exists). A
 * `cooked` product must already be delivered only (Product.assertFulfilment: refused,
 * never forced); it drops the cook options. An `adha` product (sent or kept) is
 * FEATURE_DISABLED while the adha flag is off and needs a cutting option (#131). A
 * vendor's type change goes through its change request like the rest.
 *
 * One transaction, which first locks the product row (lockProduct), for the checks and
 * the save.
 */
@Injectable()
export class UpdateProductContentUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(PRODUCT_CHANGE_REQUEST_REPOSITORY)
    private readonly changeRequests: ProductChangeRequestRepository,
    @Inject(REFERENCE_LIST_REPOSITORY)
    private readonly lists: ReferenceListRepository,
    @Inject(CATALOG_MEDIA) private readonly media: CatalogMedia,
    @Inject(CATALOG_VENDORS) private readonly vendors: CatalogVendors,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
  ) {}

  async execute(
    input: Readonly<{
      scope: ProductWriteScope;
      actorId: string;
      productId: string;
      content: ProductContentInput;
    }>,
  ): Promise<ProductView> {
    Product.assertNoRepeats(input.content);
    const saved = await this.transactions.run(async () => {
      const live = await lockWritableProduct(
        input.scope,
        input.productId,
        this.products,
        this.vendors,
      );
      ProductStatusMachine.assertEditable(live.status);
      const content = Product.withOrderType(input.content, live);
      await assertAdhaEnabled(content.orderType, this.flags);
      Product.assertOrderType(content, input.scope.kind === 'platform');
      Product.assertFulfilment(content.orderType, live.fulfilment);
      await assertDishesExist(
        content.dishId === null ? [] : [content.dishId],
        this.dishes,
        () => 'dishId',
      );
      Product.assertOwnSizes(content, live);
      await assertProductContent(
        content,
        this.lists,
        this.media,
        input.actorId,
        live.imageMediaIds,
      );
      Product.assertKeepsLivePrices(content, live);

      if (!ProductStatusMachine.needsChangeRequest(live.status)) {
        return {
          product: await this.products.saveContent(live.id, content),
          changeRequest: await this.changeRequests.findLatestOf(live.id),
        };
      }
      Product.assertSubmittable(content);
      if (input.scope.kind === 'vendor') {
        const pending = await this.changeRequests.findPendingOf(live.id);
        if (pending !== null) {
          ProductChangeRequestReviewMachine.assertCanMove(
            pending.status,
            'superseded',
          );
        }
        return {
          product: live,
          changeRequest: await this.changeRequests.openPending(
            live.id,
            input.actorId,
            content,
          ),
        };
      }
      const product = await this.products.saveContent(live.id, content);
      await this.audit.write({
        actorId: input.actorId,
        ...CATALOG_AUDIT.productUpdated,
        entityId: live.id,
      });
      return { product, changeRequest: null };
    });
    return toProductView(saved.product, saved.changeRequest, this.media);
  }
}
