import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

/** Turning a kitchen user off or back on. */
export class UpdateKitchenUserDto {
  @ApiProperty({
    description:
      '`false`: signing in is refused and their kitchen sessions end; `true`: they may sign in again.',
    example: false,
  })
  @IsBoolean()
  isActive!: boolean;
}
