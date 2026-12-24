import { forwardRef, Module } from '@nestjs/common';
import { AuditModule } from '@infra/audit/audit.module';
import { VendorsModule } from '@modules/vendors';
import { OrdersModule } from './orders.module';
import { ScopeOrderOperationUseCase } from './application/scope-order-operation.use-case';
import { AcceptVendorOrderUseCase } from './application/accept-vendor-order.use-case';
import { StartPreparingOrderUseCase } from './application/start-preparing-order.use-case';
import { MarkOrderReadyUseCase } from './application/mark-order-ready.use-case';
import { MarkOrderCollectedUseCase } from './application/mark-order-collected.use-case';
import { RequestOrderCourierUseCase } from './application/request-order-courier.use-case';
import { VendorOrderActionsController } from './api/controllers/vendor-order-actions.controller';
import { AdminOrderActionsController } from './api/controllers/admin-order-actions.controller';
/** Appended separately so existing Swagger paths keep their traversal order. */
@Module({
  imports: [forwardRef(() => OrdersModule), VendorsModule, AuditModule],
  controllers: [VendorOrderActionsController, AdminOrderActionsController],
  providers: [
    ScopeOrderOperationUseCase,
    AcceptVendorOrderUseCase,
    StartPreparingOrderUseCase,
    MarkOrderReadyUseCase,
    MarkOrderCollectedUseCase,
    RequestOrderCourierUseCase,
  ],
  // The kitchen's «طلب المندوب» reuses it (KIT-API-2, contract kitchens.md §3).
  exports: [RequestOrderCourierUseCase],
})
export class OrderOperationsModule {}
