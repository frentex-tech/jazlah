import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { organisationOf } from '@common/auth/organisation-of';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { VENDOR_AUTH_ERRORS } from '@common/decorators/vendor-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CancelReservedAnimalByVendorUseCase } from '../../application/cancel-reserved-animal-by-vendor.use-case';
import { GetVendorReservedAnimalUseCase } from '../../application/get-vendor-reserved-animal.use-case';
import { ListVendorAnimalProductsUseCase } from '../../application/list-vendor-animal-products.use-case';
import { ListVendorReservedAnimalsUseCase } from '../../application/list-vendor-reserved-animals.use-case';
import { RegisterReservedAnimalUseCase } from '../../application/register-reserved-animal.use-case';
import { AnimalBookingParamDto } from '../dto/animal-booking-param.dto';
import { CancelReservedAnimalByVendorDto } from '../dto/cancel-reserved-animal-by-vendor.dto';
import { ListVendorReservedAnimalsQueryDto } from '../dto/list-vendor-reserved-animals-query.dto';
import { RegisterReservedAnimalDto } from '../dto/register-reserved-animal.dto';
import { VendorAnimalProductsResponseDto } from '../dto/vendor-animal-products-response.dto';
import { VendorReservedAnimalPageResponseDto } from '../dto/vendor-reserved-animal-page-response.dto';
import { VendorReservedAnimalResponseDto } from '../dto/vendor-reserved-animal-response.dto';
import { toVendorAnimalProductsResponse } from '../to-vendor-animal-products-response';
import { toVendorReservedAnimalResponse } from '../to-vendor-reserved-animal-response';

/** What every route here can answer: the flag, the vendor's `visitsEnabled`, the database, auth. */
const VENDOR_ANIMAL_ERRORS = [
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.VISITS_NOT_ENABLED,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...VENDOR_AUTH_ERRORS,
] as const;

/**
 * The vendor's reserved animals (VIS-API-2 #167, animals.md §4.1): registering one from a
 * visit booking, the list and detail, cancelling. Only the vendor's own (NOT_FOUND for
 * another's). Behind the `visits` flag and the vendor's `visitsEnabled`.
 */
@ApiTags(API_TAGS.vendorAnimals.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('visits')
@Controller('vendor')
export class VendorAnimalsController {
  constructor(
    private readonly register: RegisterReservedAnimalUseCase,
    private readonly listProducts: ListVendorAnimalProductsUseCase,
    private readonly list: ListVendorReservedAnimalsUseCase,
    private readonly get: GetVendorReservedAnimalUseCase,
    private readonly cancel: CancelReservedAnimalByVendorUseCase,
  ) {}

  @Post('visits/:bookingId/animals')
  @ApiOperation({
    operationId: 'vendorRegisterReservedAnimal',
    summary: 'Register a reserved animal',
    description:
      'Vendor dashboard, from a visit booking that is `checked_in` or `completed` (else VISIT_ACTION_NOT_ALLOWED, `details { status, action: "register_animal" }`): the animal the customer chose becomes theirs, `reserved` with `depositDueAt` = now + the deposit hours, or `deposit_paid` at once with a deposit of 0. The first live animal of a booking takes its visit-fee credit. Several animals may come from one booking. The customer gets a push and inbox entry. NOT_FOUND for another vendor’s booking, or a product or size that isn’t this vendor’s active carcass product; ANIMAL_TAG_TAKEN; ANIMAL_DEPOSIT_TOO_HIGH above the agreed price; MEDIA_NOT_FOUND for a photo that isn’t the vendor’s own confirmed `visits.animal-photo` upload.',
  })
  @ApiCreatedResponse({
    type: VendorReservedAnimalResponseDto,
    description: 'The animal, as the next GET answers it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.VISIT_ACTION_NOT_ALLOWED,
    ErrorCode.ANIMAL_TAG_TAKEN,
    ErrorCode.ANIMAL_DEPOSIT_TOO_HIGH,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ...VENDOR_ANIMAL_ERRORS,
  )
  async registerAnimal(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: AnimalBookingParamDto,
    @Body() body: RegisterReservedAnimalDto,
  ): Promise<VendorReservedAnimalResponseDto> {
    const view = await this.register.execute({
      vendorId: organisationOf(user),
      userId: user.userId,
      bookingId: params.bookingId,
      productId: body.productId,
      sizeId: body.sizeId,
      tagNumber: body.tagNumber,
      weightKg: body.weightKg ?? null,
      ageMonths: body.ageMonths ?? null,
      photoMediaId: body.photoMediaId ?? null,
      agreedPriceHalalas: body.agreedPriceHalalas,
      depositHalalas: body.depositHalalas,
    });
    return toVendorReservedAnimalResponse(view);
  }

  @Get('animals/products')
  @ApiOperation({
    operationId: 'vendorListAnimalProducts',
    summary: 'Products an animal can be',
    description:
      'Vendor dashboard, the register form: this vendor’s active carcass products and their sizes, in the catalog’s order, not paged.',
  })
  @ApiOkResponse({
    type: VendorAnimalProductsResponseDto,
    description: 'The products.',
  })
  @ApiErrorResponses(...VENDOR_ANIMAL_ERRORS)
  async listAnimalProducts(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<VendorAnimalProductsResponseDto> {
    return toVendorAnimalProductsResponse(
      await this.listProducts.execute(organisationOf(user)),
    );
  }

  @Get('animals')
  @ApiOperation({
    operationId: 'vendorListReservedAnimals',
    summary: 'Reserved animals',
    description:
      'Vendor dashboard: the vendor’s animals, newest registered first, optionally of one status or one booking.',
  })
  @ApiOkResponse({
    type: VendorReservedAnimalPageResponseDto,
    description: 'One page of animals.',
  })
  @ApiErrorResponses(ErrorCode.VALIDATION_FAILED, ...VENDOR_ANIMAL_ERRORS)
  async listAnimals(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListVendorReservedAnimalsQueryDto,
  ): Promise<VendorReservedAnimalPageResponseDto> {
    const page = await this.list.execute({
      vendorId: organisationOf(user),
      status: query.status ?? null,
      bookingId: query.bookingId ?? null,
      page: toPageRequest(query),
    });
    return {
      items: page.items.map(toVendorReservedAnimalResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('animals/:id')
  @ApiOperation({
    operationId: 'vendorGetReservedAnimal',
    summary: 'A reserved animal',
    description:
      'Vendor dashboard, the animal’s detail with its customer and `vendorAllowedActions`. NOT_FOUND for an unknown id or another vendor’s.',
  })
  @ApiOkResponse({
    type: VendorReservedAnimalResponseDto,
    description: 'The animal.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ...VENDOR_ANIMAL_ERRORS,
  )
  async getAnimal(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<VendorReservedAnimalResponseDto> {
    return toVendorReservedAnimalResponse(
      await this.get.execute({
        vendorId: organisationOf(user),
        animalId: params.id,
      }),
    );
  }

  @Post('animals/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'vendorCancelReservedAnimal',
    summary: 'Cancel a reserved animal',
    description:
      'Vendor dashboard, while `reserved` or `deposit_paid` (else ANIMAL_STATUS_CONFLICT, `details.status`): the animal becomes `cancelled` (`vendor_cancelled`) with the note shown to the customer. A paid deposit is refunded in full to the original method (wallet at once, card or mada through the provider; `refundStatus` shows it). The customer gets a push and inbox entry. NOT_FOUND for an unknown id or another vendor’s.',
  })
  @ApiOkResponse({
    type: VendorReservedAnimalResponseDto,
    description: 'The animal, `cancelled`.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.ANIMAL_STATUS_CONFLICT,
    ErrorCode.TRANSACTION_CONFLICT,
    ...VENDOR_ANIMAL_ERRORS,
  )
  async cancelAnimal(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: CancelReservedAnimalByVendorDto,
  ): Promise<VendorReservedAnimalResponseDto> {
    return toVendorReservedAnimalResponse(
      await this.cancel.execute({
        vendorId: organisationOf(user),
        userId: user.userId,
        animalId: params.id,
        note: body.note,
      }),
    );
  }
}
