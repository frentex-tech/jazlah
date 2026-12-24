import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

/** The kitchen an admin gives a cooking job to (assign or reassign). */
export class AssignCookingJobDto {
  @ApiProperty({
    format: 'uuid',
    example: '3c4d5e6f-0000-4000-8000-000000000002',
    description: 'The kitchen (UUID), from the candidates.',
  })
  @IsUUID()
  kitchenId!: string;
}
