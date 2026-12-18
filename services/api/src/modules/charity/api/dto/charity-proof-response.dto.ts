import { ApiProperty } from '@nestjs/swagger';
import { CHARITY_PROOF_KINDS } from '../../domain/charity-proof-kinds.constants';

/** One photo or video proving a sacrifice was executed. */
export class CharityProofResponseDto {
  @ApiProperty({
    enum: CHARITY_PROOF_KINDS,
    example: 'photo',
    description: '`photo` or `video` (MP4): how to show `url`.',
  })
  kind!: (typeof CHARITY_PROOF_KINDS)[number];

  @ApiProperty({
    example: 'https://cdn.example.com/charity/proof/2026/12/9d8c.jpg',
    description: 'The file, at a stable URL.',
  })
  url!: string;
}
