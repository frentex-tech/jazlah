import { z } from 'zod';
import { halalasOf, sarInput } from '../../lib/money.ts';
import { toLatin } from '../../lib/phone.ts';
import type { VisitSettings, VisitSettingsWrite } from './types.ts';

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
  if (price === null || price < 1 || price > 100_000_000) errors.push('price');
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

export type SettingsForm = { fee: string; credit: boolean; noFarm: boolean; latitude: string; longitude: string; address: string; instructionsAr: string; instructionsEn: string };
export type SettingsField = 'fee' | 'latitude' | 'longitude' | 'address' | 'instructionsAr' | 'instructionsEn';

export const settingsForm = (s: VisitSettings): SettingsForm => ({
  fee: sarInput(s.visitFeeHalalas),
  credit: s.feeCreditAvailable,
  noFarm: !s.farm,
  latitude: s.farm ? String(s.farm.latitude) : '',
  longitude: s.farm ? String(s.farm.longitude) : '',
  address: s.farm?.address ?? '',
  instructionsAr: s.farm?.instructions?.ar ?? '',
  instructionsEn: s.farm?.instructions?.en ?? '',
});
const coordinate = (s: string, min: number, max: number) => {
  const v = toLatin(s.trim()).replace('٫', '.');
  return /^-?\d+(\.\d+)?$/.test(v) && Number(v) >= min && Number(v) <= max ? Number(v) : null;
};

/** The typed form → the PUT body, or the fields that are wrong (visits.md §4.1 fee 0–100,000; §5.3 farm in Saudi Arabia). */
export function settingsBody(f: SettingsForm): { body: VisitSettingsWrite } | { errors: SettingsField[] } {
  const fee = halalasOf(f.fee);
  const latitude = coordinate(f.latitude, 16, 33);
  const longitude = coordinate(f.longitude, 34, 56);
  const address = f.address.trim();
  const ar = f.instructionsAr.trim();
  const en = f.instructionsEn.trim();
  const errors: SettingsField[] = [];
  if (fee === null || fee > 100_000) errors.push('fee');
  if (!f.noFarm) {
    if (latitude === null) errors.push('latitude');
    if (longitude === null) errors.push('longitude');
    if (address.length < 2 || address.length > 200) errors.push('address');
    if (ar.length > 500) errors.push('instructionsAr');
    if (en.length > 500) errors.push('instructionsEn');
  }
  if (errors.length) return { errors };
  return { body: { visitFeeHalalas: fee!, feeCreditAvailable: f.credit, farm: f.noFarm ? null : { latitude: latitude!, longitude: longitude!, address, instructions: ar || en ? { ar: ar || null, en: en || null } : null } } };
}
