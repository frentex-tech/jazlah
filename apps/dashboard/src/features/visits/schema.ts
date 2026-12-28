import { z } from 'zod';
import { halalasOf } from '../../lib/money.ts';

/** The register body (animals.md §4.1), checked again in the BFF route before it goes to the API. */
export const RegisterAnimalSchema = z
  .object({
    productId: z.uuid(),
    sizeId: z.uuid(),
    tagNumber: z.string().trim().min(1).max(32),
    weightKg: z.number().min(0.1).max(2000).multipleOf(0.1).optional(),
    ageMonths: z.number().int().min(0).max(240).optional(),
    photoMediaId: z.uuid().optional(),
    agreedPriceHalalas: z.number().int().min(1).max(100_000_000),
    depositHalalas: z.number().int().min(0),
  })
  .refine((b) => b.depositHalalas <= b.agreedPriceHalalas, { path: ['depositHalalas'], message: 'ANIMAL_DEPOSIT_TOO_HIGH' });
export type RegisterAnimal = z.infer<typeof RegisterAnimalSchema>;

export type AnimalForm = { productId: string; sizeId: string; tag: string; weight: string; age: string; price: string; deposit: string; photoMediaId?: string };
export type AnimalField = 'product' | 'tag' | 'weight' | 'age' | 'price' | 'deposit';

const digits = (s: string) => s.trim().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace('٫', '.');

/** The typed form → the body, or the fields that are wrong (empty optional fields are left out). */
export function animalBody(f: AnimalForm): { body: RegisterAnimal } | { errors: AnimalField[] } {
  const errors: AnimalField[] = [];
  const weightKg = digits(f.weight) ? Number(digits(f.weight)) : undefined;
  const ageMonths = digits(f.age) ? Number(digits(f.age)) : undefined;
  const price = halalasOf(f.price);
  const deposit = digits(f.deposit) ? halalasOf(f.deposit) : 0;
  if (!f.productId || !f.sizeId) errors.push('product');
  if (!f.tag.trim() || f.tag.trim().length > 32) errors.push('tag');
  if (weightKg !== undefined && !(/^\d{1,4}(\.\d)?$/.test(digits(f.weight)) && weightKg >= 0.1 && weightKg <= 2000)) errors.push('weight');
  if (ageMonths !== undefined && !(/^\d{1,3}$/.test(digits(f.age)) && ageMonths <= 240)) errors.push('age');
  if (price === null || price < 1) errors.push('price');
  if (deposit === null || (price !== null && deposit > price)) errors.push('deposit');
  if (errors.length) return { errors };
  return {
    body: {
      productId: f.productId,
      sizeId: f.sizeId,
      tagNumber: f.tag.trim(),
      ...(weightKg !== undefined && { weightKg }),
      ...(ageMonths !== undefined && { ageMonths }),
      ...(f.photoMediaId && { photoMediaId: f.photoMediaId }),
      agreedPriceHalalas: price!,
      depositHalalas: deposit!,
    },
  };
}
