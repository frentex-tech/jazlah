import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { DbContext } from '@infra/database/db-context';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { UsersService } from '@modules/users';
import { assertNotificationUser } from './assert-notification-user';
import type { RegisterDeviceDto } from './dto/register-device.dto';
import type { DeviceResponseDto } from './dto/device-response.dto';
/**
 * A customer's push devices: register, unregister, erase with the account, and the
 * tokens a push to them goes to (`pushTokensOf`, chat pushes).
 */
@Injectable()
export class DevicesService {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly users: UsersService,
  ) {}
  register(
    userId: string,
    input: RegisterDeviceDto,
  ): Promise<DeviceResponseDto> {
    return this.transactions.run(async () => {
      assertNotificationUser(await this.users.lockForWrite(userId));
      const { fcmToken: token, platform, appVersion } = input;
      const row = await this.db.client.device.upsert({
        where: { token },
        create: { userId, token, platform, appVersion },
        update: { userId, platform, appVersion },
      });
      return { id: row.id, platform: row.platform, appVersion: row.appVersion };
    });
  }
  async unregister(userId: string, id: string): Promise<void> {
    await this.transactions.run(async () => {
      assertNotificationUser(await this.users.lockForWrite(userId));
      const result = await this.db.client.device.deleteMany({
        where: { id, userId },
      });
      if (result.count === 0) throw new AppError(ErrorCode.NOT_FOUND);
    });
  }
  /** The FCM tokens of the user's registered devices; none is an empty list. */
  async pushTokensOf(userId: string): Promise<string[]> {
    const rows = await this.db.client.device.findMany({
      where: { userId },
      select: { token: true },
    });
    return rows.map((row) => row.token);
  }
  async eraseOf(userId: string): Promise<void> {
    await this.db.client.device.deleteMany({ where: { userId } });
  }
}
