import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AddCartItemUseCase } from '../../application/add-cart-item.use-case';
import { ApplyCartCouponUseCase } from '../../application/apply-cart-coupon.use-case';
import { ClearCartUseCase } from '../../application/clear-cart.use-case';
import { GetCartUseCase } from '../../application/get-cart.use-case';
import { RemoveCartCouponUseCase } from '../../application/remove-cart-coupon.use-case';
import { MergeCartUseCase } from '../../application/merge-cart.use-case';
import { RemoveCartItemUseCase } from '../../application/remove-cart-item.use-case';
import { SetCartFulfilmentUseCase } from '../../application/set-cart-fulfilment.use-case';
import { UpdateCartItemUseCase } from '../../application/update-cart-item.use-case';
import { AddCartItemDto } from '../dto/add-cart-item.dto';
import { ApplyCouponDto } from '../dto/apply-coupon.dto';
import { CartResponseDto } from '../dto/cart-response.dto';
import { MergeCartResponseDto } from '../dto/merge-cart-response.dto';
import { MergeCartDto } from '../dto/merge-cart.dto';
import { SetCartFulfilmentDto } from '../dto/set-cart-fulfilment.dto';
import { UpdateCartItemDto } from '../dto/update-cart-item.dto';
import { toCartResponse } from '../to-cart-response';
import { toLineChoice } from '../to-line-choice';

/**
 * The customer’s cart, kept on the server: one store, lines priced by the catalog’s price function, a coupon, the fulfilment, the totals (CRT-API-1, CRT-API-3, SCH-API-2). The cart, its lines and the guest merge are live (CRT-API-1); the fulfilment is live (SCH-API-2); the coupon is live (CRT-API-3).
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('customer')
export class CustomerCartController {
  constructor(
    private readonly getCartUseCase: GetCartUseCase,
    private readonly clearCartUseCase: ClearCartUseCase,
    private readonly addCartItemUseCase: AddCartItemUseCase,
    private readonly updateCartItemUseCase: UpdateCartItemUseCase,
    private readonly removeCartItemUseCase: RemoveCartItemUseCase,
    private readonly setCartFulfilmentUseCase: SetCartFulfilmentUseCase,
    private readonly applyCartCouponUseCase: ApplyCartCouponUseCase,
    private readonly removeCartCouponUseCase: RemoveCartCouponUseCase,
    private readonly mergeCartUseCase: MergeCartUseCase,
  ) {}

  @Get('cart')
  @ApiTags(API_TAGS.customerCart.name)
  @ApiOperation({
    operationId: 'customerGetCart',
    summary: 'My cart',
    description:
      'Customer app, cart tab and checkout. The cart priced today: a line whose price changed since it was accepted carries a PRICE_CHANGED issue, one that can no longer be ordered as chosen an ITEM_UNAVAILABLE issue; a coupon that stopped applying is removed. An empty cart has no vendor and no lines.',
  })
  @ApiOkResponse({
    type: CartResponseDto,
    description: 'The cart.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...CUSTOMER_AUTH_ERRORS)
  async getCart(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CartResponseDto> {
    return toCartResponse(await this.getCartUseCase.execute(user.userId));
  }

  @Delete('cart')
  @ApiTags(API_TAGS.customerCart.name)
  @ApiOperation({
    operationId: 'customerClearCart',
    summary: 'Empty my cart',
    description:
      'Customer app, "empty cart". Removes every line, the coupon and the fulfilment. ORDERING_PAUSED while orders are paused (`details.messageAr`, `details.messageEn`: the admin’s message).',
  })
  @ApiOkResponse({
    type: CartResponseDto,
    description: 'The empty cart.',
  })
  @ApiErrorResponses(
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async clearCart(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CartResponseDto> {
    return toCartResponse(await this.clearCartUseCase.execute(user.userId));
  }

  @Post('cart/items')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.customerCart.name)
  @ApiOperation({
    operationId: 'customerAddCartItem',
    summary: 'Add to my cart',
    description:
      'Customer app, product page "add to cart". Prices the selection with the catalog’s rules; the same configuration (size, options, note) adds to its line’s quantity (past 99: VALIDATION_FAILED on `quantity`). A cooking line (a `cooked` product, or `cookDishId`) and a non-cooking line never share a cart that is not Adha: COOKING_CART_ISOLATED (`details.cartOrderType`, `details.productOrderType`), checked before the store. An Eid al-Adha product (with a cook option or not) and any other product never share a cart: ADHA_CART_ISOLATED (409, same details), checked first. A product of another store: CART_VENDOR_MISMATCH (`details.vendorId`, `details.vendorName`: the cart’s store). With `replaceCart` true any of these empties the cart (and its fulfilment) first, same store or not. `cookDishId` while kitchens are off: FEATURE_DISABLED. Selection refusals, in this order: PRODUCT_UNAVAILABLE, OPTION_NOT_IN_PRODUCT, SIZE_UNAVAILABLE, INCOMPATIBLE_CUTTING_PACKAGING, OPTION_REQUIRED. ORDERING_PAUSED while orders are paused (`details.messageAr`, `details.messageEn`: the admin’s message).',
  })
  @ApiOkResponse({
    type: CartResponseDto,
    description: 'The cart with the line.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.PRODUCT_UNAVAILABLE,
    ErrorCode.SIZE_UNAVAILABLE,
    ErrorCode.OPTION_NOT_IN_PRODUCT,
    ErrorCode.INCOMPATIBLE_CUTTING_PACKAGING,
    ErrorCode.OPTION_REQUIRED,
    ErrorCode.ADHA_CART_ISOLATED,
    ErrorCode.COOKING_CART_ISOLATED,
    ErrorCode.CART_VENDOR_MISMATCH,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async addCartItem(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: AddCartItemDto,
  ): Promise<CartResponseDto> {
    return toCartResponse(
      await this.addCartItemUseCase.execute(
        user.userId,
        { choice: toLineChoice(body), quantity: body.quantity },
        body.replaceCart ?? false,
      ),
    );
  }

  @Patch('cart/items/:id')
  @ApiTags(API_TAGS.customerCart.name)
  @ApiOperation({
    operationId: 'customerUpdateCartItem',
    summary: 'Change a line’s quantity',
    description:
      'Customer app, cart stepper; also how the customer accepts a changed price (send the same quantity). `cookDishId` changes the line’s cook option (null: not cooked; left out: unchanged); FEATURE_DISABLED while kitchens are off, OPTION_NOT_IN_PRODUCT for a dish the product is not cooked as, COOKING_CART_ISOLATED when it would mix cooking and other lines; a line that becomes the same choice as another joins it. NOT_FOUND for a line not in the cart. ORDERING_PAUSED while orders are paused (`details.messageAr`, `details.messageEn`: the admin’s message).',
  })
  @ApiOkResponse({
    type: CartResponseDto,
    description: 'The cart.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.PRODUCT_UNAVAILABLE,
    ErrorCode.SIZE_UNAVAILABLE,
    ErrorCode.OPTION_NOT_IN_PRODUCT,
    ErrorCode.COOKING_CART_ISOLATED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async updateCartItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    return toCartResponse(
      await this.updateCartItemUseCase.execute(
        user.userId,
        params.id,
        body.quantity,
        body.cookDishId,
      ),
    );
  }

  @Delete('cart/items/:id')
  @ApiTags(API_TAGS.customerCart.name)
  @ApiOperation({
    operationId: 'customerRemoveCartItem',
    summary: 'Remove a line',
    description:
      'Customer app, cart swipe or remove. NOT_FOUND for a line not in the cart. ORDERING_PAUSED while orders are paused (`details.messageAr`, `details.messageEn`: the admin’s message).',
  })
  @ApiOkResponse({
    type: CartResponseDto,
    description: 'The cart.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async removeCartItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<CartResponseDto> {
    return toCartResponse(
      await this.removeCartItemUseCase.execute(user.userId, params.id),
    );
  }

  @Post('cart/merge')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.customerCart.name)
  @ApiOperation({
    operationId: 'customerMergeCart',
    summary: 'Move my guest cart into my account',
    description:
      'Customer app, right after sign-in, once per guest cart (then clear the device cart). An empty account cart or one of the same store: lines are merged (the same configuration sums its quantities, up to 99). Another store: the guest cart replaces it (`replacedPreviousCart`). Lines that can no longer be ordered are skipped and counted. Guest lines of several stores: the first line that can be ordered names the store, the others are skipped and counted. Prices are the server’s, never the client’s. Repeating with the same `mergeId` changes nothing and answers the first `replacedPreviousCart` and `skippedCount` with the cart as it is now. ORDERING_PAUSED while orders are paused (`details.messageAr`, `details.messageEn`: the admin’s message), a repeat of a merged `mergeId` too: keep the `mergeId` and retry after ordering resumes.',
  })
  @ApiOkResponse({
    type: MergeCartResponseDto,
    description: 'The cart after the merge.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async mergeCart(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: MergeCartDto,
  ): Promise<MergeCartResponseDto> {
    const merged = await this.mergeCartUseCase.execute(
      user.userId,
      body.mergeId,
      body.items.map((item) => ({
        choice: toLineChoice(item),
        quantity: item.quantity,
      })),
    );
    return {
      cart: toCartResponse(merged.cart),
      replacedPreviousCart: merged.replacedPreviousCart,
      skippedCount: merged.skippedCount,
    };
  }

  @Post('cart/coupon')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.customerCart.name)
  @ApiOperation({
    operationId: 'customerApplyCoupon',
    summary: 'Apply a coupon',
    description:
      'Customer app, cart "coupon code". Replaces any coupon applied. Refusals: COUPON_NOT_FOUND (unknown or switched off), COUPON_EXPIRED, COUPON_NOT_APPLICABLE (not started yet, or not for this store or these products), COUPON_MIN_ORDER (`details.minOrderHalalas`), COUPON_LIMIT_REACHED (in all or for this customer); CART_EMPTY for an empty cart. ORDERING_PAUSED while orders are paused (`details.messageAr`, `details.messageEn`: the admin’s message).',
  })
  @ApiOkResponse({
    type: CartResponseDto,
    description: 'The cart with the coupon.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.COUPON_NOT_FOUND,
    ErrorCode.COUPON_EXPIRED,
    ErrorCode.COUPON_NOT_APPLICABLE,
    ErrorCode.COUPON_MIN_ORDER,
    ErrorCode.COUPON_LIMIT_REACHED,
    ErrorCode.CART_EMPTY,
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async applyCoupon(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: ApplyCouponDto,
  ): Promise<CartResponseDto> {
    return toCartResponse(
      await this.applyCartCouponUseCase.execute(user.userId, body.code),
    );
  }

  @Delete('cart/coupon')
  @ApiTags(API_TAGS.customerCart.name)
  @ApiOperation({
    operationId: 'customerRemoveCoupon',
    summary: 'Remove the coupon',
    description:
      'Customer app, cart. Removing none changes nothing. ORDERING_PAUSED while orders are paused (`details.messageAr`, `details.messageEn`: the admin’s message).',
  })
  @ApiOkResponse({
    type: CartResponseDto,
    description: 'The cart.',
  })
  @ApiErrorResponses(
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async removeCoupon(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CartResponseDto> {
    return toCartResponse(
      await this.removeCartCouponUseCase.execute(user.userId),
    );
  }

  @Patch('cart/fulfilment')
  @ApiTags(API_TAGS.customerCart.name)
  @ApiOperation({
    operationId: 'customerSetCartFulfilment',
    summary: 'Choose delivery or pickup, and the day',
    description:
      'Customer app, checkout first step. Refusals: CART_EMPTY; FULFILMENT_NOT_SUPPORTED (a product of the cart does not allow the method); NOT_FOUND (not one of the customer’s addresses); ADDRESS_NOT_COVERED (outside every active zone); DAY_FULL; DAY_NOT_AVAILABLE (`details.reason`: PAST_CUTOFF, CLOSED, OUTSIDE_HORIZON or VENDOR_CLOSED). An Eid al-Adha cart (#131) sends `slotId`, a slot of a season day: ADHA_SLOT_REQUIRED (`details.reason` `missing`, `notOnDate`; `notAdhaCart` for a slot on any other cart), DAY_NOT_AVAILABLE `NOT_SEASON_DAY` or `PAST_CUTOFF`, DAY_FULL (`details.slotId`, `details.remaining`: fewer carcasses left than the cart’s Adha quantities), ADHA_CUT_NOT_ALLOWED (`details.date`, `lineIds`, `allowedCutIds`), ADHA_COOKING_NOT_ALLOWED (`details.date`, `lineIds`), FULFILMENT_NOT_SUPPORTED (the day’s methods exclude the method); the fulfilment then shows the slot and its window, for pickup too. The capacity is reserved when the order is placed, not here. ORDERING_PAUSED while orders are paused (`details.messageAr`, `details.messageEn`: the admin’s message).',
  })
  @ApiOkResponse({
    type: CartResponseDto,
    description: 'The cart with its fulfilment and delivery fee.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.CART_EMPTY,
    ErrorCode.FULFILMENT_NOT_SUPPORTED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ADDRESS_NOT_COVERED,
    ErrorCode.DAY_FULL,
    ErrorCode.DAY_NOT_AVAILABLE,
    ErrorCode.ADHA_SLOT_REQUIRED,
    ErrorCode.ADHA_CUT_NOT_ALLOWED,
    ErrorCode.ADHA_COOKING_NOT_ALLOWED,
    ErrorCode.ORDERING_PAUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async setCartFulfilment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: SetCartFulfilmentDto,
  ): Promise<CartResponseDto> {
    return toCartResponse(
      await this.setCartFulfilmentUseCase.execute(user.userId, {
        method: body.method,
        addressId: body.method === 'delivery' ? (body.addressId ?? null) : null,
        date: body.date,
        slotId: body.slotId ?? null,
      }),
    );
  }
}
