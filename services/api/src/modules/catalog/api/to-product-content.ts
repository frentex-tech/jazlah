import { Money } from '@common/money/money';
import type { ProductContentInput } from '../domain/product-content-input.type';
import type { ProductContentDto } from './dto/product-content.dto';

/**
 * A validated content body as the domain's content, amounts as Money; `orderType` and
 * `dishId` left out stay out (Product.withOrderType resolves them).
 */
export function toProductContent(body: ProductContentDto): ProductContentInput {
  return {
    name: { ar: body.name.ar, en: body.name.en },
    description: {
      ar: body.description?.ar ?? null,
      en: body.description?.en ?? null,
    },
    categoryId: body.categoryId,
    meatTypeId: body.meatTypeId ?? null,
    imageMediaIds: body.imageMediaIds,
    sizes: body.sizes.map((size) => ({
      id: size.id ?? null,
      approxWeightGrams: size.approxWeightGrams,
      price: Money.of(size.priceHalalas),
      tag: size.tag == null ? null : { ar: size.tag.ar, en: size.tag.en },
    })),
    cuttings: body.cuttings.map((cutting) => ({
      cuttingStyleId: cutting.cuttingStyleId,
      extraPrice: Money.of(cutting.extraPriceHalalas),
    })),
    packagings: body.packagings.map((option) => ({
      packaging: option.packaging,
      extraPrice: Money.of(option.extraPriceHalalas),
    })),
    exclusionItemIds: body.exclusionItemIds,
    ...(body.orderType === undefined ? {} : { orderType: body.orderType }),
    ...(body.dishId === undefined ? {} : { dishId: body.dishId }),
  };
}
