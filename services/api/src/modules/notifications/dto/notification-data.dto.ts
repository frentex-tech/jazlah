import { ApiProperty } from '@nestjs/swagger';
export class NotificationDataDto {
  @ApiProperty({
    description: 'Allowlisted route key; open the authenticated order detail.',
    enum: ['order'],
    example: 'order',
  })
  route!: 'order';
  @ApiProperty({
    description: 'Order id; the order endpoint still enforces ownership.',
    format: 'uuid',
    example: 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',
  })
  id!: string;
}
