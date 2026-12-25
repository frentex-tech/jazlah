import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { IdParamDto } from '@common/dto/id-param.dto';

/** The `:id` (conversation) and `:messageId` path parameters. */
export class MessageParamDto extends IdParamDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0',
    description: 'The message id.',
  })
  @IsUUID()
  messageId!: string;
}
