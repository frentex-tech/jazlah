import { ApiProperty } from '@nestjs/swagger';
import { OptionalLocalizedTextResponseDto } from '@common/dto/optional-localized-text-response.dto';

/** A vendor's farm (§3.2). */
export class VisitFarmResponseDto {
  @ApiProperty({ example: 24.7136, description: 'Latitude in degrees.' })
  latitude!: number;

  @ApiProperty({ example: 46.6753, description: 'Longitude in degrees.' })
  longitude!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'مزرعة الخير، طريق الثمامة، الرياض',
    description: 'Free text; null when the vendor gave none.',
  })
  address!: string | null;

  @ApiProperty({
    type: OptionalLocalizedTextResponseDto,
    nullable: true,
    description:
      'The vendor’s arrival notes; null when none, and on the public lists. When set, one language may be null, never both.',
  })
  instructions!: OptionalLocalizedTextResponseDto | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'The store’s contact phone (E.164): only in the customer’s own active booking; null everywhere else.',
  })
  phone!: string | null;

  @ApiProperty({
    example:
      'https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753',
    description:
      'A Google Maps directions link built from the coordinates. On iOS the app opens Apple Maps with the coordinates itself.',
  })
  directionsUrl!: string;
}
