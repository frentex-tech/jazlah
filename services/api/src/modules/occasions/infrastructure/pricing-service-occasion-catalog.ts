import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  GetPublicProductUseCase,
  PRODUCT_PACKAGINGS,
  PricingService,
  type LineQuote,
} from '@modules/catalog';
import type { OccasionLineChoice } from '../domain/occasion-line-choice.type';
import type { OccasionLineQuote } from '../domain/occasion-line-quote.type';
import type { OccasionLineRefusal } from '../domain/occasion-line-refusal.type';
import { OCCASION_LINE_REFUSALS } from '../domain/occasion-line-refusals.constants';
import type { OccasionCatalog } from '../domain/ports/occasion-catalog.port';

type Packaging = (typeof PRODUCT_PACKAGINGS)[number];
type Defaults = Readonly<{
  cuttingStyleId: string | null;
  packaging: Packaging | null;
}>;

/**
 * `OccasionCatalog` on the catalog: the product's first cutting and packaging options
 * fill what the line leaves out (`GetPublicProductUseCase`), then `PricingService.quoteLines`
 * prices it. The catalog's line errors are the refusals by the same names; OPTION_REQUIRED
 * can't happen once the first cut is taken, and keeps the price.
 */
@Injectable()
export class PricingServiceOccasionCatalog implements OccasionCatalog {
  constructor(
    private readonly products: GetPublicProductUseCase,
    private readonly pricing: PricingService,
  ) {}

  async priceLines(
    lines: readonly OccasionLineChoice[],
  ): Promise<OccasionLineQuote[]> {
    const ids = [...new Set(lines.map((line) => line.productId))];
    const defaults = new Map(
      await Promise.all(
        ids.map(async (id) => [id, await this.defaultsOf(id)] as const),
      ),
    );
    const chosen = lines.map((line) => {
      const first = defaults.get(line.productId);
      return {
        line,
        cuttingStyleId: line.cuttingStyleId ?? first?.cuttingStyleId ?? null,
        packaging:
          line.packaging === null
            ? (first?.packaging ?? null)
            : toPackaging(line.packaging),
      };
    });
    const quotes = await this.pricing.quoteLines(
      chosen.map(({ line, cuttingStyleId, packaging }) => ({
        productId: line.productId,
        sizeId: line.sizeId,
        quantity: line.quantity,
        exclusionItemIds: line.exclusionItemIds,
        cuttingStyleId,
        packaging: packaging ?? null,
        // A cook dish is refused before pricing (COOK_OPTION_INVALID) until occasions take #126's cooking.
        cookDishId: null,
      })),
    );
    return quotes.map((quote, index) => {
      const packaging = chosen[index]?.packaging;
      return packaging === undefined
        ? refused('OPTION_NOT_IN_PRODUCT', quote)
        : toOccasionQuote(quote, packaging);
    });
  }

  /** The product's first options; none for a product the public can't see (it prices as PRODUCT_UNAVAILABLE). */
  private async defaultsOf(productId: string): Promise<Defaults> {
    try {
      const { product } = await this.products.execute(productId);
      return {
        cuttingStyleId: product.cuttings[0]?.cuttingStyleId ?? null,
        packaging: product.packagings[0]?.packaging ?? null,
      };
    } catch (error) {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND) {
        return { cuttingStyleId: null, packaging: null };
      }
      throw error;
    }
  }
}

function toOccasionQuote(
  quote: LineQuote,
  packaging: Packaging | null,
): OccasionLineQuote {
  const { priced, product } = quote;
  const refusal = OCCASION_LINE_REFUSALS.find((name) =>
    priced.errors.includes(name),
  );
  if (refusal !== undefined || product === null || product.size === null) {
    return refused(refusal ?? 'PRODUCT_UNAVAILABLE', quote);
  }
  return {
    refusal: null,
    unit: priced.unitPrice,
    cuttingStyleId: product.cutting?.id ?? null,
    packaging,
    names: {
      name: product.name,
      imageUrl: product.imageUrl,
      size: product.size,
      cutting: product.cutting,
      exclusions: product.exclusions,
      cookDish: null,
    },
  };
}

function refused(
  refusal: OccasionLineRefusal,
  { priced }: LineQuote,
): OccasionLineQuote {
  return {
    refusal,
    unit: priced.unitPrice,
    cuttingStyleId: null,
    packaging: null,
    names: null,
  };
}

/** The catalog's packaging of a name; undefined for a name it doesn't know (OPTION_NOT_IN_PRODUCT). */
function toPackaging(name: string): Packaging | undefined {
  return PRODUCT_PACKAGINGS.find((packaging) => packaging === name);
}
