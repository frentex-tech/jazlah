import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  GetPublicProductUseCase,
  ListPublicCategoriesUseCase,
  ListPublicProductsUseCase,
  ReadCatalogNamesUseCase,
} from '@modules/catalog';
import { VendorDirectory } from '@modules/vendors';
import type { CmsLinkColumns } from './cms-link-columns.type';
import type { CmsLinkTarget } from './cms-link-target.type';
import type { CMS_LINK_TARGET_KINDS } from './cms-link-target-kinds.constants';

/**
 * What a banner's or pop-up's link may open: something a customer can see, a published
 * product of an active store in an active category, an active category or an active
 * store. `assert` refuses anything else with VALIDATION_FAILED on `link.id`
 * (`notFound`); `search` lists them for the link picker (QA F-3), from the same reads,
 * so the picker never offers what `assert` refuses. By design (QA G-4) the picker also
 * hides a published product that is out of stock, which `assert` accepts: the customer
 * can still open its page, shown as unavailable. `named` names saved links whatever
 * their state now (QA G-1).
 */
@Injectable()
export class CmsLinkTargets {
  /** The most `search` answers: a picker narrows by text, it does not page. */
  static readonly SEARCH_LIMIT = 20;

  constructor(
    private readonly product: GetPublicProductUseCase,
    private readonly products: ListPublicProductsUseCase,
    private readonly categories: ListPublicCategoriesUseCase,
    private readonly vendors: VendorDirectory,
    private readonly names: ReadCatalogNamesUseCase,
  ) {}

  async assert(link: Partial<CmsLinkColumns>): Promise<void> {
    const { linkKind: kind, linkId: id } = link;
    if (id == null || kind == null || (await this.exists(kind, id))) return;
    throw new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [{ field: 'link.id', constraints: ['notFound'] }],
    });
  }

  /** Up to SEARCH_LIMIT targets of the kind whose name contains `q` (any when null). */
  async search(
    kind: (typeof CMS_LINK_TARGET_KINDS)[number],
    q: string | null,
  ): Promise<CmsLinkTarget[]> {
    const limit = CmsLinkTargets.SEARCH_LIMIT;
    if (kind === 'store') {
      return [...(await this.vendors.activeNames(q, limit))].map(
        ([id, name]) => ({ id, name, vendorName: null }),
      );
    }
    if (kind === 'category') {
      const text = q?.toLowerCase() ?? '';
      return (await this.categories.execute())
        .map(({ item }) => ({ id: item.id, name: item.name, vendorName: null }))
        .filter(
          ({ name }) =>
            name.ar.toLowerCase().includes(text) ||
            name.en.toLowerCase().includes(text),
        )
        .slice(0, limit);
    }
    const page = await this.products.execute(q === null ? {} : { text: q }, {
      cursor: null,
      limit,
    });
    return page.items.map((card) => ({
      id: card.summary.id,
      name: card.summary.name,
      vendorName: card.vendorName,
    }));
  }

  /** The targets with these ids, whatever their state now: what saved links are called (QA G-1). */
  async named(
    kind: (typeof CMS_LINK_TARGET_KINDS)[number],
    ids: readonly string[],
  ): Promise<CmsLinkTarget[]> {
    if (kind === 'store') {
      return [...(await this.vendors.namesOf(ids))].map(([id, name]) => ({
        id,
        name,
        vendorName: null,
      }));
    }
    const items = await this.names.execute(kind, ids);
    const vendorNames = await this.vendors.namesOf(
      items.flatMap((item) => item.vendorId ?? []),
    );
    return items.map((item) => ({
      id: item.id,
      name: item.name,
      vendorName:
        item.vendorId === null
          ? null
          : (vendorNames.get(item.vendorId) ?? null),
    }));
  }

  private async exists(kind: string, id: string): Promise<boolean> {
    if (kind === 'store') return this.vendors.isActive(id);
    if (kind === 'category') {
      return (await this.categories.execute()).some(
        (category) => category.item.id === id,
      );
    }
    try {
      await this.product.execute(id);
      return true;
    } catch (error) {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND)
        return false;
      throw error;
    }
  }
}
