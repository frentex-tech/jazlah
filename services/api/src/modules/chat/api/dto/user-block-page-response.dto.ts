import { ApiProperty } from '@nestjs/swagger';
import { UserBlockResponseDto } from './user-block-response.dto';

/** A page of the users the caller blocked, newest first. */
export class UserBlockPageResponseDto {
  @ApiProperty({
    type: [UserBlockResponseDto],
    description: 'The blocks on this page (`blocked: true`).',
  })
  items!: UserBlockResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
