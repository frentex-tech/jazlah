import {
  Body,
  Controller,
  Get,
  Ip,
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
import { CreateFeedTypeUseCase } from '../../application/create-feed-type.use-case';
import { ListAdminFeedTypesUseCase } from '../../application/list-admin-feed-types.use-case';
import { UpdateFeedTypeUseCase } from '../../application/update-feed-type.use-case';
import { AdminFeedTypeResponseDto } from '../dto/admin-feed-type-response.dto';
import { AdminFeedTypesResponseDto } from '../dto/admin-feed-types-response.dto';
import { CreateFeedTypeDto } from '../dto/create-feed-type.dto';
import { ListAdminFeedTypesQueryDto } from '../dto/list-admin-feed-types-query.dto';
import { UpdateFeedTypeDto } from '../dto/update-feed-type.dto';
import { toAdminFeedTypeResponse } from '../to-admin-feed-type-response';

/** The feed types as admins manage them (FED-API-1, feed.md §4.7), area `feed`; open while the `feed` flag is off. */
@ApiTags(API_TAGS.adminFeed.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequirePermission('feed')
@Controller('admin/feed/types')
export class AdminFeedTypesController {
  constructor(
    private readonly listUseCase: ListAdminFeedTypesUseCase,
    private readonly createUseCase: CreateFeedTypeUseCase,
    private readonly updateUseCase: UpdateFeedTypeUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'adminListFeedTypes',
    summary: 'Feed types',
    description:
      'Admin dashboard, «سوق الأعلاف» › «أنواع الأعلاف»: the types by display order with their live listings count; hidden ones with `includeHidden=true`.',
  })
  @ApiOkResponse({ type: AdminFeedTypesResponseDto, description: 'The types.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async list(
    @Query() query: ListAdminFeedTypesQueryDto,
  ): Promise<AdminFeedTypesResponseDto> {
    const types = await this.listUseCase.execute(query.includeHidden ?? false);
    return { items: types.map(toAdminFeedTypeResponse) };
  }

  @Post()
  @ApiOperation({
    operationId: 'adminCreateFeedType',
    summary: 'Add a feed type',
    description:
      'Admin dashboard: adds a visible type, audited (`feed.type.created`). FEED_TYPE_CODE_TAKEN when the code exists; TRANSACTION_CONFLICT: send again.',
  })
  @ApiCreatedResponse({
    type: AdminFeedTypeResponseDto,
    description: 'The new type.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_TYPE_CODE_TAKEN,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Body() body: CreateFeedTypeDto,
  ): Promise<AdminFeedTypeResponseDto> {
    return toAdminFeedTypeResponse(
      await this.createUseCase.execute(user.userId, ip ?? null, {
        code: body.code,
        name: { ar: body.name.ar, en: body.name.en },
        sortOrder: body.sortOrder,
      }),
    );
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'adminUpdateFeedType',
    summary: 'Change a feed type',
    description:
      'Admin dashboard: renames, reorders, hides or shows a type, audited (`feed.type.updated`). A hidden type takes no new listing, request or application; its old ones stay readable. NOT_FOUND for an unknown id; TRANSACTION_CONFLICT: send again.',
  })
  @ApiOkResponse({
    type: AdminFeedTypeResponseDto,
    description: 'The type after the change.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
    @Body() body: UpdateFeedTypeDto,
  ): Promise<AdminFeedTypeResponseDto> {
    return toAdminFeedTypeResponse(
      await this.updateUseCase.execute(user.userId, ip ?? null, params.id, {
        name:
          body.name === undefined
            ? undefined
            : { ar: body.name.ar, en: body.name.en },
        sortOrder: body.sortOrder,
        isHidden: body.isHidden,
      }),
    );
  }
}
