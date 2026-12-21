// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'story_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StoryResponseDto _$StoryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StoryResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'mediaKind',
      'mediaUrl',
      'durationMs',
      'authorType',
      'authorName',
      'caption',
      'link',
      'vendor',
      'createdAt',
      'publishedAt',
      'expiresAt',
      'status',
      'isExpired',
      'orderId',
      'orderNumber',
      'rejectionReason',
      'viewCount',
      'reviewedAt',
    ],
  );
  final val = StoryResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    mediaKind: $checkedConvert(
      'mediaKind',
      (v) => $enumDecode(
        _$StoryResponseDtoMediaKindEnumEnumMap,
        v,
        unknownValue: StoryResponseDtoMediaKindEnum.unknownDefaultOpenApi,
      ),
    ),
    mediaUrl: $checkedConvert('mediaUrl', (v) => v as String?),
    durationMs: $checkedConvert('durationMs', (v) => (v as num?)?.toInt()),
    authorType: $checkedConvert(
      'authorType',
      (v) => $enumDecode(
        _$StoryAuthorTypeEnumMap,
        v,
        unknownValue: StoryAuthorType.unknownDefaultOpenApi,
      ),
    ),
    authorName: $checkedConvert('authorName', (v) => v as String),
    caption: $checkedConvert('caption', (v) => v as String?),
    link: $checkedConvert(
      'link',
      (v) => v == null
          ? null
          : StoryLinkResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    vendor: $checkedConvert(
      'vendor',
      (v) => v == null
          ? null
          : StoryVendorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    publishedAt: $checkedConvert(
      'publishedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    expiresAt: $checkedConvert(
      'expiresAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$StoryResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: StoryResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    isExpired: $checkedConvert('isExpired', (v) => v as bool),
    orderId: $checkedConvert('orderId', (v) => v as String?),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String?),
    rejectionReason: $checkedConvert('rejectionReason', (v) => v as String?),
    viewCount: $checkedConvert('viewCount', (v) => (v as num).toInt()),
    reviewedAt: $checkedConvert(
      'reviewedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$StoryResponseDtoToJson(StoryResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'mediaKind': _$StoryResponseDtoMediaKindEnumEnumMap[instance.mediaKind]!,
      'mediaUrl': instance.mediaUrl,
      'durationMs': instance.durationMs,
      'authorType': _$StoryAuthorTypeEnumMap[instance.authorType]!,
      'authorName': instance.authorName,
      'caption': instance.caption,
      'link': instance.link?.toJson(),
      'vendor': instance.vendor?.toJson(),
      'createdAt': instance.createdAt.toIso8601String(),
      'publishedAt': instance.publishedAt?.toIso8601String(),
      'expiresAt': instance.expiresAt?.toIso8601String(),
      'status': _$StoryResponseDtoStatusEnumEnumMap[instance.status]!,
      'isExpired': instance.isExpired,
      'orderId': instance.orderId,
      'orderNumber': instance.orderNumber,
      'rejectionReason': instance.rejectionReason,
      'viewCount': instance.viewCount,
      'reviewedAt': instance.reviewedAt?.toIso8601String(),
    };

const _$StoryResponseDtoMediaKindEnumEnumMap = {
  StoryResponseDtoMediaKindEnum.photo: 'photo',
  StoryResponseDtoMediaKindEnum.video: 'video',
  StoryResponseDtoMediaKindEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$StoryAuthorTypeEnumMap = {
  StoryAuthorType.customer: 'customer',
  StoryAuthorType.vendor: 'vendor',
  StoryAuthorType.platform: 'platform',
  StoryAuthorType.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$StoryResponseDtoStatusEnumEnumMap = {
  StoryResponseDtoStatusEnum.pending: 'pending',
  StoryResponseDtoStatusEnum.approved: 'approved',
  StoryResponseDtoStatusEnum.rejected: 'rejected',
  StoryResponseDtoStatusEnum.hidden: 'hidden',
  StoryResponseDtoStatusEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
