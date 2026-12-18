import { Module } from '@nestjs/common';
import { UsersModule } from '@modules/users';
import { CustomersModule } from '@modules/customers';
import { SmsModule } from '@integrations/sms';
import { PushModule } from '@integrations/push';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { provideWorkers } from '@infra/queue/provide-workers';
import { NOTIFICATION_DELIVERIES } from './domain/ports/notification-delivery.repository.port';
import { PrismaNotificationDeliveryRepository } from './infrastructure/prisma-notification-delivery.repository';
import { MaterializeNotificationUseCase } from './application/materialize-notification.use-case';
import { RelayNotificationsUseCase } from './application/relay-notifications.use-case';
import { SendNotificationUseCase } from './application/send-notification.use-case';
import { DevicesService } from './devices.service';
import { WelcomePushService } from './welcome-push.service';
import { InboxService } from './inbox.service';
import { AdminCampaignsController } from './controllers/admin.controller';
import { CustomerNotificationsController } from './controllers/customer.controller';
import { NotificationProcessor } from './notification.processor';
import { NotificationMaintenanceProcessor } from './notification-maintenance.processor';
import { NotificationRetentionProcessor } from './notification-retention.processor';
import { NotificationScheduler } from './notification.scheduler';
@Module({
  imports: [
    UsersModule,
    CustomersModule,
    SmsModule,
    PushModule,
    QueueRegistrationModule.register(
      { name: QUEUE_NAMES.notifications },
      { name: QUEUE_NAMES.notificationMaintenance },
      { name: QUEUE_NAMES.notificationRetention },
    ),
  ],
  controllers: [CustomerNotificationsController, AdminCampaignsController],
  providers: [
    DevicesService,
    WelcomePushService,
    InboxService,
    MaterializeNotificationUseCase,
    RelayNotificationsUseCase,
    SendNotificationUseCase,
    {
      provide: NOTIFICATION_DELIVERIES,
      useClass: PrismaNotificationDeliveryRepository,
    },
    ...provideWorkers(
      NotificationProcessor,
      NotificationMaintenanceProcessor,
      NotificationRetentionProcessor,
      NotificationScheduler,
    ),
  ],
  exports: [DevicesService, InboxService],
})
export class NotificationsModule {}
