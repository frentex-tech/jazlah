import { z } from 'zod';
import { OCCASION_FULFILMENTS } from '../domain/occasion-fulfilments.constants';

/** `occasion_requests.fulfilment`, free text read back through this schema (R21). */
export const OCCASION_FULFILMENT_SCHEMA = z.enum(OCCASION_FULFILMENTS);
