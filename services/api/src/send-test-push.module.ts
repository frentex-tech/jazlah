import { Module } from '@nestjs/common';
import { AppConfigModule } from '@config/app-config.module';
import { DatabaseModule } from '@infra/database/database.module';
import { PushModule } from '@integrations/push';

@Module({ imports: [AppConfigModule, DatabaseModule, PushModule] })
export class SendTestPushModule {}
