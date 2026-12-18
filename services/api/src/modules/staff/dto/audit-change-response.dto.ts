import { ApiProperty } from '@nestjs/swagger';

/** One field of a snapshot before or after an action. */
export class AuditChangeResponseDto {
  @ApiProperty({ example: 'status', description: 'The field.' })
  key!: string;

  @ApiProperty({
    example: 'الحالة',
    description: 'Its name to show, in the request’s language.',
  })
  label!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'preparing',
    description: 'Its value as text; null when empty.',
  })
  value!: string | null;
}
