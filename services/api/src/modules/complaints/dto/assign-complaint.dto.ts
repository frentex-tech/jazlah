import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, ValidateIf } from 'class-validator';

/** Who handles a complaint. */
export class AssignComplaintDto {
  @ApiProperty({
    format: 'uuid',
    nullable: true,
    example: '1b2c3d4e-0000-4000-8000-000000000001',
    description:
      'An active staff user (UUID), or null to unassign. Unknown: NOT_FOUND.',
  })
  @ValidateIf((dto: AssignComplaintDto) => dto.staffUserId !== null)
  @IsUUID()
  staffUserId!: string | null;
}
