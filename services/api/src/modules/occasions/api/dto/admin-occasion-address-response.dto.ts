import { ApiProperty } from '@nestjs/swagger';

/** The delivery address as it was when the request was made. */
export class AdminOccasionAddressResponseDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '7c8d9e0f-1a2b-4c3d-8e4f-5a6b7c8d9e01',
    description:
      'The saved address it came from; null once that address is deleted.',
  })
  savedAddressId!: string | null;

  @ApiProperty({ example: 'القاعة', description: 'The address’s label.' })
  label!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'الرياض',
    description: 'The city; null if none was given.',
  })
  city!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'الملقا',
    description: 'The district; null if none was given.',
  })
  district!: string | null;

  @ApiProperty({
    example: 'الرياض، الملقا، قاعة الفرح',
    description: 'The address on one line.',
  })
  text!: string;

  @ApiProperty({ example: 24.8, description: 'Latitude, in degrees.' })
  latitude!: number;

  @ApiProperty({ example: 46.6, description: 'Longitude, in degrees.' })
  longitude!: number;
}
