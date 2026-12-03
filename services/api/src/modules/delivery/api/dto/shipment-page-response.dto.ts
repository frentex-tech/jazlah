import { ApiProperty } from '@nestjs/swagger';
import { ShipmentResponseDto } from './shipment-response.dto';
export class ShipmentPageResponseDto {
  @ApiProperty({
    type: [ShipmentResponseDto],
    description: 'One page of shipments.',
  })
  items!: readonly ShipmentResponseDto[];
  @ApiProperty({
    example: null,
    type: String,
    nullable: true,
    description: 'Next opaque cursor; null at the end.',
  })
  nextCursor!: string | null;
}
