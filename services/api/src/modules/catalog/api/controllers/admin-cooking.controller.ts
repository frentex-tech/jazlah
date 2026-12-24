import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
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
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { CreateDishUseCase } from '../../application/create-dish.use-case';
import { GetDishUseCase } from '../../application/get-dish.use-case';
import { GetProductCookingUseCase } from '../../application/get-product-cooking.use-case';
import { ListDishesUseCase } from '../../application/list-dishes.use-case';
import { ReplaceProductCookingUseCase } from '../../application/replace-product-cooking.use-case';
import { UpdateDishUseCase } from '../../application/update-dish.use-case';
import { CreateDishDto } from '../dto/create-dish.dto';
import { DishPageResponseDto } from '../dto/dish-page-response.dto';
import { DishResponseDto } from '../dto/dish-response.dto';
import { ListDishesQueryDto } from '../dto/list-dishes-query.dto';
import { ProductCookingResponseDto } from '../dto/product-cooking-response.dto';
import { ReplaceProductCookingDto } from '../dto/replace-product-cooking.dto';
import { UpdateDishDto } from '../dto/update-dish.dto';
import { toDishResponse } from '../to-dish-response';
import { toProductCookingResponse } from '../to-product-cooking-response';
import { RequireFeatureFlag } from '@common/features/require-feature-flag.decorator';

/**
 * The catalog's kitchens side for admins (KIT-API-1, contract §5.1, §5.4): the dishes
 * kitchens cook, and the cook options of JAZLA's products. The admin area `kitchens` (dish reads also `catalog`);
 * every route answers FEATURE_DISABLED while `features.kitchens` is off, before its body
 * or id is validated (the common guard, QA F-1; the use cases check it too). Writes are audited.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('kitchens')
@RequireFeatureFlag('kitchens')
export class AdminCookingController {
  constructor(
    private readonly listDishes: ListDishesUseCase,
    private readonly getDish: GetDishUseCase,
    private readonly createDish: CreateDishUseCase,
    private readonly updateDish: UpdateDishUseCase,
    private readonly getCooking: GetProductCookingUseCase,
    private readonly replaceCooking: ReplaceProductCookingUseCase,
  ) {}

  @Get('dishes')
  // Reads also for the catalog area: the product form picks a cooked product's dish.
  @RequirePermission('catalog', 'kitchens')
  @ApiTags(API_TAGS.adminDishes.name)
  @ApiOperation({
    operationId: 'adminListDishes',
    summary: 'The dishes, by name',
    description:
      'Admin dashboard, kitchens, dishes tab. Every dish, by Arabic name, with how many kitchens cook it; `isActive` filters active or inactive ones. Keyset paging: send `nextCursor` back as `cursor` until it is null. FEATURE_DISABLED while `features.kitchens` is off.',
  })
  @ApiOkResponse({
    type: DishPageResponseDto,
    description: 'One page of dishes.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async dishes(
    @Query() query: ListDishesQueryDto,
  ): Promise<DishPageResponseDto> {
    const page = await this.listDishes.execute(
      query.isActive === undefined ? {} : { isActive: query.isActive },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toDishResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('dishes/:id')
  // Reads also for the catalog area: the product form picks a cooked product's dish.
  @RequirePermission('catalog', 'kitchens')
  @ApiTags(API_TAGS.adminDishes.name)
  @ApiOperation({
    operationId: 'adminGetDish',
    summary: 'One dish',
    description:
      'Admin dashboard, kitchens, dish form. NOT_FOUND for an unknown id; FEATURE_DISABLED while `features.kitchens` is off.',
  })
  @ApiOkResponse({ type: DishResponseDto, description: 'The dish.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async dish(@Param() params: IdParamDto): Promise<DishResponseDto> {
    return toDishResponse(await this.getDish.execute(params.id));
  }

  @Post('dishes')
  @ApiTags(API_TAGS.adminDishes.name)
  @ApiOperation({
    operationId: 'adminCreateDish',
    summary: 'Add a dish',
    description:
      'Admin dashboard, kitchens, new dish form. Adds a dish (active unless `isActive` is false) that kitchens can cook and cooked products and cook options can name. DISH_NAME_TAKEN (`details.field` `ar` or `en`) for a name another dish has, letter case ignored; FEATURE_DISABLED while `features.kitchens` is off. Audited.',
  })
  @ApiCreatedResponse({ type: DishResponseDto, description: 'The new dish.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.DISH_NAME_TAKEN,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async addDish(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateDishDto,
  ): Promise<DishResponseDto> {
    return toDishResponse(
      await this.createDish.execute({
        actorId: user.userId,
        dish: {
          name: { ar: body.name.ar, en: body.name.en },
          servesPeople: body.servesPeople,
          cost: Money.of(body.costHalalas),
          ...(body.isActive === undefined ? {} : { isActive: body.isActive }),
        },
      }),
    );
  }

  @Patch('dishes/:id')
  @ApiTags(API_TAGS.adminDishes.name)
  @ApiOperation({
    operationId: 'adminUpdateDish',
    summary: 'Edit or switch off a dish',
    description:
      'Admin dashboard, kitchens, dish form. Changes only the fields sent; applies at once. A dish switched off is no longer offered as a cook option and its cooked products show as unavailable. NOT_FOUND for an unknown id; DISH_NAME_TAKEN (`details.field`) for a name another dish has; FEATURE_DISABLED while `features.kitchens` is off. Audited.',
  })
  @ApiOkResponse({ type: DishResponseDto, description: 'The dish as saved.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.DISH_NAME_TAKEN,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async editDish(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateDishDto,
  ): Promise<DishResponseDto> {
    return toDishResponse(
      await this.updateDish.execute({
        actorId: user.userId,
        dishId: params.id,
        changes: {
          ...(body.name === undefined
            ? {}
            : { name: { ar: body.name.ar, en: body.name.en } }),
          ...(body.servesPeople === undefined
            ? {}
            : { servesPeople: body.servesPeople }),
          ...(body.costHalalas === undefined
            ? {}
            : { cost: Money.of(body.costHalalas) }),
          ...(body.isActive === undefined ? {} : { isActive: body.isActive }),
        },
      }),
    );
  }

  @Get('products/:id/cooking')
  @ApiTags(API_TAGS.adminProducts.name)
  @ApiOperation({
    operationId: 'adminGetProductCooking',
    summary: 'A product’s cook options («اطبخها لي»)',
    description:
      'Admin dashboard, JAZLA product, cooking tab. Every cook option stored, by dish name, with whether its dish is active. NOT_FOUND for an unknown product; FEATURE_DISABLED while `features.kitchens` is off.',
  })
  @ApiOkResponse({
    type: ProductCookingResponseDto,
    description: 'The product’s cook options.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async cooking(
    @Param() params: IdParamDto,
  ): Promise<ProductCookingResponseDto> {
    return toProductCookingResponse(await this.getCooking.execute(params.id));
  }

  @Put('products/:id/cooking')
  @ApiTags(API_TAGS.adminProducts.name)
  @ApiOperation({
    operationId: 'adminReplaceProductCooking',
    summary: 'Replace a JAZLA product’s cook options',
    description:
      'Admin dashboard, JAZLA product, cooking tab. Replaces the whole list of dishes the product can be cooked as, each with its extra per unit (halalas, VAT included); an empty list removes them all. Applies at once, whatever the product’s status. Customers are offered only active dishes an active kitchen cooks. ' +
      'Errors: COOKING_PLATFORM_ONLY for a product that is not JAZLA’s, or a `cooked` one; VALIDATION_FAILED for a dish named twice (`isNotRepeated`); NOT_FOUND for an unknown product, and for an unknown dish with `details.field` `cookOptions.<i>.dishId`; FEATURE_DISABLED while `features.kitchens` is off. Audited.',
  })
  @ApiOkResponse({
    type: ProductCookingResponseDto,
    description: 'The product’s cook options as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COOKING_PLATFORM_ONLY,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async replaceProductCooking(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: ReplaceProductCookingDto,
  ): Promise<ProductCookingResponseDto> {
    return toProductCookingResponse(
      await this.replaceCooking.execute({
        actorId: user.userId,
        productId: params.id,
        cookOptions: body.cookOptions.map((option) => ({
          dishId: option.dishId,
          extraPrice: Money.of(option.extraPriceHalalas),
        })),
      }),
    );
  }
}
