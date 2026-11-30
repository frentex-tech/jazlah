import { Module } from '@nestjs/common';
import { AppConfigModule } from '@config/app-config.module';
import { DatabaseModule } from '@infra/database/database.module';
import { RedisModule } from '@infra/redis/redis.module';
import { RedisService } from '@infra/redis/redis.service';
import { StorageModule } from '@integrations/storage';
import { ActiveCoverageZonesCache, COVERAGE_REDIS } from '@modules/coverage';
import { UsersModule } from '@modules/users';
import { PlatformVendorModule } from '@modules/vendors';

/**
 * What `pnpm db:seed` needs and nothing more: configuration, the database, the storage
 * integration (placeholder files), users (users and staff access as the API makes
 * them), the platform vendor's creation, and Redis for the coverage zones cache only
 * (bumped as CoverageModule wires it, after a seeded zone changes). No HTTP server or queue.
 */
@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    RedisModule,
    StorageModule,
    UsersModule,
    PlatformVendorModule,
  ],
  providers: [
    ActiveCoverageZonesCache,
    { provide: COVERAGE_REDIS, useExisting: RedisService },
  ],
})
export class SeedModule {}
