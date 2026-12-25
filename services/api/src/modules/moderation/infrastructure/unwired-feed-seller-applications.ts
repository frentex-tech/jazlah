import { Injectable } from '@nestjs/common';
import type { FeedSellerApplications } from '../domain/ports/feed-seller-applications.port';
import { unwired } from './unwired';

/** TEMP (#150 draft): stands in for feed's export until #149 pushes it; removed before the PR is ready. */
@Injectable()
export class UnwiredFeedSellerApplications implements FeedSellerApplications {
  list(): Promise<never> {
    return unwired();
  }

  find(): Promise<never> {
    return unwired();
  }

  lockForWrite(): Promise<never> {
    return unwired();
  }

  approve(): Promise<never> {
    return unwired();
  }

  reject(): Promise<never> {
    return unwired();
  }
}
