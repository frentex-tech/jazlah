import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { COMPLAINT_PRIORITIES } from '../complaint-priorities.constants';

/** Escalating (or de-escalating) a complaint. */
export class UpdateComplaintDto {
  @ApiProperty({
    enum: COMPLAINT_PRIORITIES,
    example: 'urgent',
    description: '`urgent` escalates.',
  })
  @IsIn(COMPLAINT_PRIORITIES)
  priority!: (typeof COMPLAINT_PRIORITIES)[number];
}
