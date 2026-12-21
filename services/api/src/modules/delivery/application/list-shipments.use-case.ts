import { Inject, Injectable } from '@nestjs/common';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { Page } from '@common/pagination/page.type';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import type { Shipment } from '../domain/shipment.type';
import type { ShipmentListFilter } from '../domain/shipment-list-filter.type';
@Injectable()
export class ListShipmentsUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
  ) {}
  execute(
    filter: ShipmentListFilter,
    page: PageRequest,
  ): Promise<Page<Shipment>> {
    return this.shipments.list(filter, page);
  }
}
