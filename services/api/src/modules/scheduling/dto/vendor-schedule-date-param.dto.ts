import { PickType } from '@nestjs/swagger';
import { VendorCapacityDateParamDto } from './vendor-capacity-date-param.dto';

/** One day of the signed-in vendor. */
export class VendorScheduleDateParamDto extends PickType(
  VendorCapacityDateParamDto,
  ['date'] as const,
) {}
