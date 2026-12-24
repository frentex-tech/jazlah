import { maskPhoneNumber } from '@common/phone/mask-phone-number';
import type { KitchenAccess } from '@modules/users';
import type { KitchenUserResponseDto } from './dto/kitchen-user-response.dto';

/** A kitchen user as admins see it: the phone masked. */
export function toKitchenUserResponse(
  access: KitchenAccess,
): KitchenUserResponseDto {
  return {
    id: access.userId,
    name: access.name,
    phone: maskPhoneNumber(access.phone),
    isActive: access.isActive,
    lastSignInAt: access.lastSignInAt,
    invitedAt: access.invitedAt,
  };
}
