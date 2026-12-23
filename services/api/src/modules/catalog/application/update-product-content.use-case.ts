import { Inject, Injectable } from '@nestjs/common';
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
import type { ProductContent } from '../domain/product-content.type';
import { ProductChangeRequestReviewMachine } from '../domain/product-change-request-review.state-machine';
import { ProductStatusMachine } from '../domain/product-status.state-machine';
import {
  DISH_REPOSITORY,
  type DishRepository,
} from '../domain/ports/dish.repository.port';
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
 * The order type follows Product.assertOrderType (KIT-API-1): `cooked` only for JAZLA,
 * with a dish that exists; it then sets fulfilment to delivery and drops the cook
 * options. A vendor's type change goes through its change request like the rest.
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
  ) {}

  async execute(
    input: Readonly<{
      scope: ProductWriteScope;
      actorId: string;
      productId: string;
      content: ProductContent;
    }>,
  ): Promise<ProductView> {
    Product.assertNoRepeats(input.content);
    Product.assertOrderType(input.content, input.scope.kind === 'platform');
    await assertDishesExist(
      input.content.dishId === null ? [] : [input.content.dishId],
      this.dishes,
    );
    const saved = await this.transactions.run(async () => {
      const live = await lockWritableProduct(
        input.scope,
        input.productId,
        this.products,
        this.vendors,
      );
      ProductStatusMachine.assertEditable(live.status);
      Product.assertOwnSizes(input.content, live);
      await assertProductContent(
        input.content,
        this.lists,
        this.media,
        input.actorId,
        live.imageMediaIds,
      );
      Product.assertKeepsLivePrices(input.content, live);
      // Only JAZLA's products become cooked (assertOrderType), and then delivered only.
      if (
        input.content.orderType === 'cooked' &&
        live.fulfilment !== 'delivery'
      ) {
        await this.products.setFulfilment(live.id, 'delivery');
      }

      if (!ProductStatusMachine.needsChangeRequest(live.status)) {
        return {
          product: await this.products.saveContent(live.id, input.content),
          changeRequest: await this.changeRequests.findLatestOf(live.id),
        };
      }
      Product.assertSubmittable(input.content);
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
            input.content,
          ),
        };
      }
      const product = await this.products.saveContent(live.id, input.content);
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
