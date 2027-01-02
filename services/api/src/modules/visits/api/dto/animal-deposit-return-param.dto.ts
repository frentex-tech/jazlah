import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID } from 'class-validator';

/** Path parameters of the animal deposit browser payment return route. */
export class AnimalDepositReturnParamDto {
  @ApiProperty({ description: 'Hosted payment provider.', example: 'geidea' })
  @IsString()
  provider!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'The reserved animal, for the authenticated lookup.',
    example: '3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d',
  })
  @IsUUID()
  animalId!: string;

  @ApiProperty({
    description: 'Storefront language. Falls back to Arabic.',
    example: 'en',
  })
  @IsString()
  locale!: string;
}
