import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, ValidateIf } from 'class-validator';

/** Who handles a complaint. */
export class AssignComplaintDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '1b2c3d4e-0000-4000-8000-000000000001',
    description:
      'An active staff user (UUID) who can open complaints: the owner or a role holding `complaints`, as listed by `GET /v1/admin/complaints/assignees`; or null to unassign. Not active staff: NOT_FOUND; staff without the area: COMPLAINT_ASSIGNEE_NOT_ALLOWED.',
  })
  @ValidateIf((dto: AssignComplaintDto) => dto.staffUserId !== null)
  @IsUUID()
  staffUserId!: string | null;
}
