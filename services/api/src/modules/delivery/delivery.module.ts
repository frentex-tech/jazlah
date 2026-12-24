import { ReadCodTotalsUseCase } from './application/read-cod-totals.use-case';
import { Global, Module } from '@nestjs/common';
import { AuditModule } from '@infra/audit/audit.module';
import { DeliveryIntegrationModule } from '@integrations/delivery';
import {
  OrdersModule,
  ORDER_COURIER_READER,
  ORDER_DELIVERY_EVENTS,
  ORDER_TRANSITION_EFFECT,
} from '@modules/orders';
import { SHIPMENT_REPOSITORY } from './domain/ports/shipment.repository.port';
import { ReadCollectedCashUseCase } from './application/read-collected-cash.use-case';
import { PrismaShipmentRepository } from './infrastructure/prisma-shipment.repository';
import { EnsureOrderShipmentUseCase } from './application/ensure-order-shipment.use-case';
import { DispatchShipmentUseCase } from './application/dispatch-shipment.use-case';
import { RedispatchOrderShipmentUseCase } from './application/redispatch-order-shipment.use-case';
import { AssignShipmentUseCase } from './application/assign-shipment.use-case';
import { ChangeShipmentStatusUseCase } from './application/change-shipment-status.use-case';
import { ReadOrderDeliveryEventsUseCase } from './application/read-order-delivery-events.use-case';
import { ReadOrderCourierUseCase } from './application/read-order-courier.use-case';
import { FindShipmentUseCase } from './application/find-shipment.use-case';
import { ListShipmentsUseCase } from './application/list-shipments.use-case';
import { ReadCodOutstandingUseCase } from './application/read-cod-outstanding.use-case';
import { CreateCodSettlementUseCase } from './application/create-cod-settlement.use-case';
import { SettleCodSettlementUseCase } from './application/settle-cod-settlement.use-case';
import { RescheduleDeliveryUseCase } from './application/reschedule-delivery.use-case';
import { AdminShipmentsController } from './api/controllers/admin-shipments.controller';
import { VendorShipmentsController } from './api/controllers/vendor-shipments.controller';
import { AdminCodController } from './api/controllers/admin-cod.controller';
import { AdminRescheduleController } from './api/controllers/admin-reschedule.controller';
import { AdminRescheduleDaysController } from './api/controllers/admin-reschedule-days.controller';

/** Global only to bind the orders' ports (transition effect, courier reader) without a circular module import; cooking injects `RedispatchOrderShipmentUseCase` through it. */
@Global()
@Module({
  imports: [AuditModule, DeliveryIntegrationModule, OrdersModule],
  controllers: [
    AdminShipmentsController,
    VendorShipmentsController,
    AdminCodController,
    AdminRescheduleController,
    AdminRescheduleDaysController,
  ],
  providers: [
    PrismaShipmentRepository,
    { provide: SHIPMENT_REPOSITORY, useExisting: PrismaShipmentRepository },
    EnsureOrderShipmentUseCase,
    ReadCollectedCashUseCase,
    {
      provide: ORDER_TRANSITION_EFFECT,
      useExisting: EnsureOrderShipmentUseCase,
    },
    DispatchShipmentUseCase,
    RedispatchOrderShipmentUseCase,
    AssignShipmentUseCase,
    ChangeShipmentStatusUseCase,
    FindShipmentUseCase,
    ListShipmentsUseCase,
    ReadCodTotalsUseCase,
    ReadCodOutstandingUseCase,
    CreateCodSettlementUseCase,
    SettleCodSettlementUseCase,
    RescheduleDeliveryUseCase,
    ReadOrderCourierUseCase,
    { provide: ORDER_COURIER_READER, useExisting: ReadOrderCourierUseCase },
    ReadOrderDeliveryEventsUseCase,
    {
      provide: ORDER_DELIVERY_EVENTS,
      useExisting: ReadOrderDeliveryEventsUseCase,
    },
  ],
  exports: [
    ORDER_TRANSITION_EFFECT,
    ORDER_COURIER_READER,
    ORDER_DELIVERY_EVENTS,
    EnsureOrderShipmentUseCase,
    RedispatchOrderShipmentUseCase,
    ReadCodTotalsUseCase,
    ReadCollectedCashUseCase,
  ],
})
export class DeliveryModule {}
