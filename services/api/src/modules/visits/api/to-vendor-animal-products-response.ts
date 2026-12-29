import type { AnimalProduct } from '../domain/animal-product.type';
import type { VendorAnimalProductsResponseDto } from './dto/vendor-animal-products-response.dto';

/** The register form's products and sizes (animals.md §4.1). */
export function toVendorAnimalProductsResponse(
  products: readonly AnimalProduct[],
): VendorAnimalProductsResponseDto {
  return {
    items: products.map((p) => ({
      id: p.id,
      nameAr: p.name.ar,
      nameEn: p.name.en,
      sizes: p.sizes.map((s) => ({
        id: s.id,
        nameAr: s.name.ar,
        nameEn: s.name.en,
      })),
    })),
  };
}
