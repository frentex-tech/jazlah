import { PartialType } from '@nestjs/swagger';
import { CreateBannerDto } from './create-banner.dto';

/** Changes to a banner: only the fields sent; null clears a phone image, `link`, `startsAt` or `endsAt`. */
export class UpdateBannerDto extends PartialType(CreateBannerDto) {}
