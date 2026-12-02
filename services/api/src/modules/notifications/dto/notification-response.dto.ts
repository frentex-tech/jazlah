import { ApiProperty } from '@nestjs/swagger';
import { NotificationDataDto } from './notification-data.dto';
export class NotificationResponseDto {
  @ApiProperty({
    description: 'Inbox entry id.',
    format: 'uuid',
    example: 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',
  })
  id!: string;
  @ApiProperty({
    description: 'Stable transactional event type.',
    example: 'confirmed',
  })
  type!: string;
  @ApiProperty({ description: 'Arabic title.', example: 'تأكد طلبك' })
  titleAr!: string;
  @ApiProperty({ description: 'English title.', example: 'Order confirmed' })
  titleEn!: string;
  @ApiProperty({
    description: 'Arabic message.',
    example: 'طلبك تأكد، وبنجهزه لك في الموعد.',
  })
  bodyAr!: string;
  @ApiProperty({
    description: 'English message.',
    example: 'Your order is confirmed for your selected date.',
  })
  bodyEn!: string;
  @ApiProperty({
    description: 'Allowlisted navigation data without PII.',
    type: NotificationDataDto,
  })
  data!: NotificationDataDto;
  @ApiProperty({
    description: 'UTC read timestamp, null until read.',
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
  })
  readAt!: string | null;
  @ApiProperty({
    description: 'UTC creation timestamp.',
    format: 'date-time',
    example: '2026-12-02T12:00:00.000Z',
  })
  createdAt!: string;
}
