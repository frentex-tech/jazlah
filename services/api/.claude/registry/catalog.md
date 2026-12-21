# Registry: Catalog

One line per building block: name, path, purpose; the detail is in that file's doc comment. Listed by the index, `.claude/REGISTRY.md`. Paths are relative to `services/api/`.

- **CatalogModule** — `src/modules/catalog/index.ts` — admin lists, cutting and packaging rules, products with their review and change requests, public browsing; exports `PricingService` and the pricing types, and the public reads `GetPublicProductUseCase`, `ListPublicCategoriesUseCase`, `ListPublicProductsUseCase` (the CMS link check and picker).
- **PricingService** — `src/modules/catalog/application/pricing.service.ts` — the authoritative price of a product line (`priceLine`, `PRICE_LINE_ERRORS`) for the cart, checkout and occasions; `quoteLines` prices several lines at once with what each shows (`LineQuote`, `QuotedProduct`).
- **PublicCatalogCache** — `src/modules/catalog/domain/ports/public-catalog-cache.port.ts` — the cache of public catalog answers (`remember`, `invalidate`); Redis implementation `infrastructure/redis-public-catalog-cache.ts`, fake in `domain/fakes/`; writes invalidate through `infrastructure/invalidate-after-writes.ts`. Internal to the module.
- **AddProductRatingUseCase** — `src/modules/catalog/application/add-product-rating.use-case.ts` — exported: the ratings module adds a rating's order stars to each product's counters (port `domain/ports/product-ratings.port.ts`, `infrastructure/prisma-product-ratings.ts`, fake in `domain/fakes/`); cards carry them as `rating`, null while `ratings` is off.
