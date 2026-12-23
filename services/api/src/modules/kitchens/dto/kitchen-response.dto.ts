import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { KITCHEN_STATUSES } from '../kitchen-statuses.constants';
import type { KitchenStatus } from '../kitchen-status.type';
import { KitchenDishResponseDto } from './kitchen-dish-response.dto';
import { KitchenLocationDto } from './kitchen-location.dto';
import { KitchenSupervisorResponseDto } from './kitchen-supervisor-response.dto';
import { KitchenZoneResponseDto } from './kitchen-zone-response.dto';

/** A contracted kitchen, for admins. */
export class KitchenResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The kitchen (UUID).',
    example: 'a1b2c3d4-0000-4000-8000-000000000001',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The kitchen name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({ description: 'The city.', example: 'الرياض' })
  city!: string;

  @ApiProperty({
    description: 'The street address.',
    example: 'طريق الملك فهد، حي العليا',
  })
  address!: string;

  @ApiProperty({
    type: KitchenLocationDto,
    description: 'The courier pickup point.',
  })
  location!: KitchenLocationDto;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The pickup point mobile, E.164; null when none.',
    example: '+966551234567',
  })
  phone!: string | null;

  @ApiProperty({
    type: [KitchenZoneResponseDto],
    description: 'The coverage zones it serves.',
  })
  zones!: KitchenZoneResponseDto[];

  @ApiProperty({
    type: [KitchenDishResponseDto],
    description: 'The dishes it cooks.',
  })
  dishes!: KitchenDishResponseDto[];

  @ApiProperty({ description: 'Dishes per Riyadh day.', example: 40 })
  dailyCapacity!: number;

  @ApiProperty({
    description: 'Dishes booked for today (Riyadh day).',
    example: 12,
  })
  todayLoad!: number;

  @ApiProperty({
    description: '`todayLoad >= dailyCapacity`: no new job for today.',
    example: false,
  })
  isFullToday!: boolean;

  @ApiProperty({
    enum: KITCHEN_STATUSES,
    enumName: 'KitchenStatus',
    description: '`paused`: takes no new jobs, keeps those it has.',
    example: 'active',
  })
  status!: KitchenStatus;

  @ApiProperty({
    type: KitchenSupervisorResponseDto,
    nullable: true,
    description: 'Its earliest-invited active user; null when none.',
  })
  supervisor!: KitchenSupervisorResponseDto | null;

  @ApiProperty({ description: 'Its active users.', example: 2 })
  usersCount!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'When it was added (UTC).',
    example: '2026-12-23T08:00:00.000Z',
  })
  createdAt!: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'When it last changed (UTC).',
    example: '2026-12-23T08:00:00.000Z',
  })
  updatedAt!: Date;
}
