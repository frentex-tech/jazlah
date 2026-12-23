import type { OccasionType } from '../domain/occasion-type.type';
import type { OccasionTypeResponseDto } from './dto/occasion-type-response.dto';

/** An occasion type as the public list shows it. */
export function toOccasionTypeResponse(
  type: OccasionType,
): OccasionTypeResponseDto {
  return {
    id: type.id,
    code: type.code,
    name: type.name,
    description: type.description,
    imageUrl: type.imageUrl,
  };
}
