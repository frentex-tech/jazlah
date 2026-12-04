import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import type { Shipment } from '../domain/shipment.type';
@Injectable()
export class FindShipmentUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
  ) {}
  async execute(id: string, vendorId?: string): Promise<Shipment> {
    const shipment = await this.shipments.find(id, vendorId);
    if (shipment === null) throw new AppError(ErrorCode.NOT_FOUND);
    return shipment;
  }
}
