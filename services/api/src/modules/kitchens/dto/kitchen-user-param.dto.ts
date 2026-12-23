import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

/** The `:id/users/:userId` path parameters: the kitchen and its user, UUIDs. */
export class KitchenUserParamDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The kitchen (UUID).',
    example: 'a1b2c3d4-0000-4000-8000-000000000001',
  })
  @IsUUID()
  id!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'The user (UUID).',
    example: '1b2c3d4e-0000-4000-8000-000000000001',
  })
  @IsUUID()
  userId!: string;
}
