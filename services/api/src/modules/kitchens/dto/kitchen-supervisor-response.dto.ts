import { ApiProperty } from '@nestjs/swagger';

/** The kitchen's supervisor: its earliest-invited active user. */
export class KitchenSupervisorResponseDto {
  @ApiProperty({
    description: 'Their name, as the admin gave it.',
    example: 'سالم العتيبي',
  })
  name!: string;
}
