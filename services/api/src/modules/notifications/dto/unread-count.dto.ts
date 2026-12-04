import { ApiProperty } from '@nestjs/swagger';
export class UnreadCountDto {
  @ApiProperty({
    description: 'Unread entries owned by the signed-in customer.',
    minimum: 0,
    example: 3,
  })
  count!: number;
}
