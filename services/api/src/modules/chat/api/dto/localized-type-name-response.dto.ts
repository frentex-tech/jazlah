import { ApiProperty } from '@nestjs/swagger';

/** A feed type's name in both languages. */
export class LocalizedTypeNameResponseDto {
  @ApiProperty({ description: 'In Arabic.', example: 'برسيم' })
  ar!: string;

  @ApiProperty({ description: 'In English.', example: 'Alfalfa' })
  en!: string;
}
