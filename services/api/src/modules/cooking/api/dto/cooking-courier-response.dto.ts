import { ApiProperty } from '@nestjs/swagger';

/** A driver of a cooking job: Jazlah’s meat driver, or the customer shipment’s courier. */
export class CookingCourierResponseDto {
  @ApiProperty({ example: 'فهد', description: 'The driver’s name.' })
  name!: string;

  @ApiProperty({
    example: '+966500000000',
    description: 'The driver’s Saudi mobile, E.164.',
  })
  phone!: string;
}
