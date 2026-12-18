import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** The role a staff member holds. */
export class StaffRoleResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5a6b7c8d-0000-4000-8000-000000000001',
    description: 'The role (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name in both languages.',
  })
  name!: LocalizedTextResponseDto;
}
