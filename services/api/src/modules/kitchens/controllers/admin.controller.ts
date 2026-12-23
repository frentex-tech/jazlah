import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CreateKitchenUserDto } from '../dto/create-kitchen-user.dto';
import { CreateKitchenDto } from '../dto/create-kitchen.dto';
import { KitchenPageResponseDto } from '../dto/kitchen-page-response.dto';
import { KitchenResponseDto } from '../dto/kitchen-response.dto';
import { KitchenUserListResponseDto } from '../dto/kitchen-user-list-response.dto';
import { KitchenUserParamDto } from '../dto/kitchen-user-param.dto';
import { KitchenUserResponseDto } from '../dto/kitchen-user-response.dto';
import { ListKitchensQueryDto } from '../dto/list-kitchens-query.dto';
import { UpdateKitchenUserDto } from '../dto/update-kitchen-user.dto';
import { UpdateKitchenDto } from '../dto/update-kitchen.dto';
import { KitchenUsersService } from '../kitchen-users.service';
import { KitchensService } from '../kitchens.service';

/**
 * The contracted kitchens for admins (KIT-API-1, contract kitchens.md §5.2, §5.3), behind
 * the `kitchens` flag; area `kitchens`. Every change is audited and answers what the
 * next GET answers.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.adminKitchens.name)
@Controller('admin/kitchens')
@RequirePermission('kitchens')
@RequireFeature('kitchens')
export class AdminKitchensController {
  constructor(
    private readonly kitchens: KitchensService,
    private readonly kitchenUsers: KitchenUsersService,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'adminListKitchens',
    summary: 'The kitchens, by name',
    description:
      'Admin dashboard, kitchens page: every kitchen (or those of `status`) by Arabic name, with its zones, dishes, today’s load and supervisor. Keyset paging: send `nextCursor` back as `cursor` until it is null; no total count.',
  })
  @ApiOkResponse({ type: KitchenPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  list(@Query() query: ListKitchensQueryDto): Promise<KitchenPageResponseDto> {
    return this.kitchens.list(query);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'adminGetKitchen',
    summary: 'One kitchen',
    description:
      'Admin dashboard, the kitchen editor. NOT_FOUND for an unknown id.',
  })
  @ApiOkResponse({ type: KitchenResponseDto, description: 'The kitchen.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  read(@Param() params: IdParamDto): Promise<KitchenResponseDto> {
    return this.kitchens.get(params.id);
  }

  @Post()
  @ApiOperation({
    operationId: 'adminCreateKitchen',
    summary: 'Add a kitchen',
    description:
      'Admin dashboard, the kitchen editor. KITCHEN_NAME_TAKEN: another kitchen has the name (`details.field` `ar` or `en`, whatever the case). NOT_FOUND: an unknown zone or dish (`details.field` `zoneIds` or `dishIds`). VALIDATION_FAILED also for a location outside Saudi Arabia (`location`, constraint `isInSaudiArabia`).',
  })
  @ApiCreatedResponse({
    type: KitchenResponseDto,
    description: 'The new kitchen.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.KITCHEN_NAME_TAKEN,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateKitchenDto,
  ): Promise<KitchenResponseDto> {
    return this.kitchens.create(body, user.userId);
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'adminUpdateKitchen',
    summary: 'Edit, pause or resume a kitchen',
    description:
      'Admin dashboard, the kitchen editor. Changes only the fields sent; `zoneIds` and `dishIds` replace the lists. Pausing or lowering the capacity below today’s load only stops new jobs. Errors as for adding, and NOT_FOUND for an unknown id.',
  })
  @ApiOkResponse({
    type: KitchenResponseDto,
    description: 'The kitchen as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.KITCHEN_NAME_TAKEN,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateKitchenDto,
  ): Promise<KitchenResponseDto> {
    return this.kitchens.update(params.id, body, user.userId);
  }

  @Get(':id/users')
  @ApiOperation({
    operationId: 'adminListKitchenUsers',
    summary: 'The users of a kitchen',
    description:
      'Admin dashboard, the kitchen’s users tab: every user, active or not, earliest invited first; not paged. NOT_FOUND for an unknown kitchen.',
  })
  @ApiOkResponse({
    type: KitchenUserListResponseDto,
    description: 'The users.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listUsers(@Param() params: IdParamDto): Promise<KitchenUserListResponseDto> {
    return this.kitchenUsers.list(params.id);
  }

  @Post(':id/users')
  @ApiOperation({
    operationId: 'adminAddKitchenUser',
    summary: 'Invite a user to a kitchen',
    description:
      'Admin dashboard, the kitchen’s users tab. Creates the user when no one has the phone; they then sign in with a code by SMS on the kitchen panel. KITCHEN_ACCESS_ALREADY_HELD: the phone is active in another kitchen. STAFF_ALREADY_EXISTS: already active in this one. NOT_FOUND for an unknown kitchen.',
  })
  @ApiCreatedResponse({
    type: KitchenUserResponseDto,
    description: 'The user.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.KITCHEN_ACCESS_ALREADY_HELD,
    ErrorCode.STAFF_ALREADY_EXISTS,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  addUser(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: CreateKitchenUserDto,
  ): Promise<KitchenUserResponseDto> {
    return this.kitchenUsers.add(params.id, body, user.userId);
  }

  @Patch(':id/users/:userId')
  @ApiOperation({
    operationId: 'adminUpdateKitchenUser',
    summary: 'Turn a kitchen user off or back on',
    description:
      'Admin dashboard, the kitchen’s users tab. Off: signing in is refused and their kitchen sessions end. NOT_FOUND for a kitchen or user not linked.',
  })
  @ApiOkResponse({
    type: KitchenUserResponseDto,
    description: 'The user as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateUser(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: KitchenUserParamDto,
    @Body() body: UpdateKitchenUserDto,
  ): Promise<KitchenUserResponseDto> {
    return this.kitchenUsers.setActive(
      params.id,
      params.userId,
      body.isActive,
      user.userId,
    );
  }
}
