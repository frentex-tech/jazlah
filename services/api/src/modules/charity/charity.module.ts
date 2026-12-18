import { Module } from '@nestjs/common';
import { SettingsModule } from '@modules/settings';
import { AdminCharityController } from './api/controllers/admin.controller';
import { CustomerCharityController } from './api/controllers/customer.controller';
import { PublicCharityController } from './api/controllers/public.controller';

/**
 * Sahm Al-Khair (CHR-API-1): charity sacrifices run by Jazlah, split into shares that customers buy with an intention; batches fill, the admin executes them with proof, contributors are notified. Behind the `charity` feature flag. Until its tasks land, the controllers carry the contract and answer NOT_IMPLEMENTED.
 */
@Module({
  imports: [SettingsModule],
  controllers: [
    PublicCharityController,
    CustomerCharityController,
    AdminCharityController,
  ],
})
export class CharityModule {}
