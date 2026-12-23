import { ApiProperty } from '@nestjs/swagger';
import { AdminOccasionStaffResponseDto } from './admin-occasion-staff-response.dto';

/** The quote of a request, as admins see it. */
export class AdminOccasionQuoteResponseDto {
  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 118000,
    description:
      'The admin’s price per carcass, in halalas; null on an automatic quote.',
  })
  carcassUnitHalalas!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 49567,
    description: 'Services, in halalas.',
  })
  servicesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 5000,
    description: 'Delivery, in halalas.',
  })
  deliveryHalalas!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'شامل الذبح والتقطيع',
    description: 'The admin’s note to the customer; null without one.',
  })
  note!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-04T11:00:00.000Z',
    description: 'When it was quoted (UTC).',
  })
  quotedAt!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-06T11:00:00.000Z',
    description: 'When it expires (UTC).',
  })
  expiresAt!: string;

  @ApiProperty({
    type: AdminOccasionStaffResponseDto,
    nullable: true,
    description: 'Who quoted it; null on an automatic quote.',
  })
  quotedBy!: AdminOccasionStaffResponseDto | null;
}
