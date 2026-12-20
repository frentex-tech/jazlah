import { Module } from '@nestjs/common';
import { UsersModule } from '@modules/users';
import { CustomersModule } from '@modules/customers';
import { LoyaltyModule } from '@modules/loyalty';
import { SettingsModule } from '@modules/settings';
import { CatalogModule } from '@modules/catalog';
import { OrderStatsModule } from '@modules/orders';
import { CAMPAIGN_LINKS } from './domain/ports/campaign-links.port';
import { CatalogCampaignLinks } from './infrastructure/catalog-campaign-links';
import { AuditModule } from '@infra/audit/audit.module';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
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
import { CampaignProcessor } from './campaign.processor';
import { CAMPAIGNS } from './domain/ports/campaign.repository.port';
import { CAMPAIGN_AUDIENCE } from './domain/ports/campaign-audience.port';
import { CAMPAIGN_FEATURE } from './domain/ports/campaign-feature.port';
import { SettingsCampaignFeature } from './infrastructure/settings-campaign-feature';
import { PrismaCampaignRepository } from './infrastructure/prisma-campaign.repository';
import { ModulesCampaignAudience } from './infrastructure/modules-campaign-audience';
import { CreateCampaignUseCase } from './application/create-campaign.use-case';
import { UpdateCampaignUseCase } from './application/update-campaign.use-case';
import { DeleteCampaignUseCase } from './application/delete-campaign.use-case';
import { SendCampaignUseCase } from './application/send-campaign.use-case';
import { CancelCampaignUseCase } from './application/cancel-campaign.use-case';
import { PreviewCampaignAudienceUseCase } from './application/preview-campaign-audience.use-case';
import { ListCampaignsUseCase } from './application/list-campaigns.use-case';
import { GetCampaignUseCase } from './application/get-campaign.use-case';
import { RunDueCampaignsUseCase } from './application/run-due-campaigns.use-case';
@Module({
  imports: [
    UsersModule,
    CustomersModule,
    OrderStatsModule,
    CatalogModule,
    LoyaltyModule,
    SettingsModule,
    AuditModule,
    SmsModule,
    PushModule,
    QueueRegistrationModule.register(
      { name: QUEUE_NAMES.notifications },
      { name: QUEUE_NAMES.notificationMaintenance },
      { name: QUEUE_NAMES.notificationRetention },
      { name: QUEUE_NAMES.campaigns },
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
    { provide: CAMPAIGNS, useClass: PrismaCampaignRepository },
    { provide: CAMPAIGN_AUDIENCE, useClass: ModulesCampaignAudience },
    { provide: CAMPAIGN_FEATURE, useClass: SettingsCampaignFeature },
    { provide: CAMPAIGN_LINKS, useClass: CatalogCampaignLinks },
    { provide: CLOCK, useClass: SystemClock },
    CreateCampaignUseCase,
    UpdateCampaignUseCase,
    DeleteCampaignUseCase,
    SendCampaignUseCase,
    CancelCampaignUseCase,
    PreviewCampaignAudienceUseCase,
    ListCampaignsUseCase,
    GetCampaignUseCase,
    RunDueCampaignsUseCase,
    ...provideWorkers(
      NotificationProcessor,
      NotificationMaintenanceProcessor,
      NotificationRetentionProcessor,
      CampaignProcessor,
      NotificationScheduler,
    ),
  ],
  exports: [DevicesService, InboxService],
})
export class NotificationsModule {}
