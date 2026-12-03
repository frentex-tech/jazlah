import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
export class ListShipmentsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    format: 'uuid',
    description: 'Only shipments of this order; vendor scoping always applies.',
  })
  @IsOptional()
  @IsUUID()
  orderId?: string;
}
