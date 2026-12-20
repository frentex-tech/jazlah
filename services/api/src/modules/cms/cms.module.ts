import { CatalogModule } from '@modules/catalog';
import { VendorsModule } from '@modules/vendors';
import { CmsLinkTargets } from './cms-link-targets.service';
import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { MediaModule } from '@modules/media';
import { OrderStatsModule } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { AdminBannersService } from './admin-banners.service';
import { AdminPagesService } from './admin-pages.service';
import { AdminPopupsService } from './admin-popups.service';
import { CmsFeedService } from './cms-feed.service';
import { AdminCmsController } from './controllers/admin.controller';
import { CustomerCmsController } from './controllers/customer.controller';
import { PublicCmsController } from './controllers/public.controller';

/**
 * What the marketing team shows in the app (CMS-API-1, FR-ADM-09), behind the `content`
 * flag: home banners and pop-ups scheduled by instant (the dashboard enters Riyadh time),
 * and the static pages in Arabic and English markdown.
 */
@Module({
  imports: [
    AuditModule,
    MediaModule,
    OrderStatsModule,
    SettingsModule,
    CatalogModule,
    VendorsModule,
  ],
  controllers: [AdminCmsController, PublicCmsController, CustomerCmsController],
  providers: [
    AdminBannersService,
    CmsLinkTargets,
    AdminPopupsService,
    AdminPagesService,
    CmsFeedService,
    { provide: CLOCK, useClass: SystemClock },
  ],
})
export class CmsModule {}
