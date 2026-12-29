import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

/** The `:bookingId` path parameter: the visit booking an animal is registered from. */
export class AnimalBookingParamDto {
  @ApiProperty({
    format: 'uuid',
    example: '8a1b2c3d-0000-4e5f-8a9b-0c1d2e3f4a5b',
    description:
      'The visit booking (UUID) the animal was chosen in; another value is VALIDATION_FAILED on `bookingId`.',
  })
  @IsUUID()
  bookingId!: string;
}
