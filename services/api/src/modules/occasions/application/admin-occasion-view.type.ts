import type { OccasionCustomer } from '../domain/occasion-customer.type';
import type { OccasionView } from './occasion-view.type';

/** A request as the admin detail shows it: the detail's view plus its customer. */
export type AdminOccasionView = OccasionView &
  Readonly<{ customer: OccasionCustomer }>;
