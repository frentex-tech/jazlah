import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsUUID,
} from 'class-validator';

/** Record that a full sacrifice was slaughtered, with its proof. */
export class ExecuteCharitySacrificeDto {
  @ApiProperty({
    type: [String],
    format: 'uuid',
    minItems: 1,
    maxItems: 10,
    example: ['9d8c7b6a-5f4e-4d3c-b2a1-0f9e8d7c6b5a'],
    description:
      'The proof photos and videos, 1 to 10: confirmed uploads with purpose `charity.proof` (POST /v1/admin/media/uploads). Another file: VALIDATION_FAILED on `proofMediaIds`.',
  })
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  proofMediaIds!: string[];
}
