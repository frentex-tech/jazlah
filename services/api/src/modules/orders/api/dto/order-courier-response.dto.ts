import { ApiProperty } from '@nestjs/swagger';

/** The courier delivering an order, as the admin recorded them. */
export class OrderCourierResponseDto {
  @ApiProperty({ example: 'أبو فهد', description: 'The courier’s name.' })
  name!: string;

  @ApiProperty({
    example: '+966500000003',
    description: 'The courier’s mobile, E.164.',
  })
  phone!: string;
}
