import { PartialType } from '@nestjs/swagger';
import { CreatePopupDto } from './create-popup.dto';

/** Changes to a pop-up: only the fields sent; null clears `imageId`, `link`, `startsAt` or `endsAt`. */
export class UpdatePopupDto extends PartialType(CreatePopupDto) {}
