import { ApiProperty } from '@nestjs/swagger';

/** The delivery address as it was when the request was sent (a snapshot: editing the saved address changes nothing). */
export class OccasionAddressResponseDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: 'c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f',
    description:
      'The saved address it came from; null once that address is deleted.',
  })
  savedAddressId!: string | null;

  @ApiProperty({
    example: 'البيت',
    description: 'The customer’s label for it.',
  })
  label!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'الرياض',
    description: 'The city; null when not given.',
  })
  city!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'الياسمين',
    description: 'The district; null when not given.',
  })
  district!: string | null;

  @ApiProperty({
    example: 'الرياض، الياسمين، شارع 12',
    description: 'The address on one line, as «العنوان» shows it.',
  })
  text!: string;

  @ApiProperty({ example: 24.82, description: 'Latitude of the map point.' })
  latitude!: number;

  @ApiProperty({ example: 46.64, description: 'Longitude of the map point.' })
  longitude!: number;
}
