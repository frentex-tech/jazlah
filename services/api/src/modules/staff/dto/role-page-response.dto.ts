import { ApiProperty } from '@nestjs/swagger';
import { RoleResponseDto } from './role-response.dto';

/** One page of roles, the owner role first, then newest first. */
export class RolePageResponseDto {
  @ApiProperty({
    type: [RoleResponseDto],
    description: 'The items on this page.',
  })
  items!: RoleResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0xOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
