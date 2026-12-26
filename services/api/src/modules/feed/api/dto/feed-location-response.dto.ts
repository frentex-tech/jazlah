import { ApiProperty } from '@nestjs/swagger';

/** A point on the map: exact for the owner, rounded to 2 decimals for everyone else (D-5). */
export class FeedLocationResponseDto {
  @ApiProperty({ description: 'Latitude in decimal degrees.', example: 24.71 })
  latitude!: number;

  @ApiProperty({ description: 'Longitude in decimal degrees.', example: 46.68 })
  longitude!: number;
}
