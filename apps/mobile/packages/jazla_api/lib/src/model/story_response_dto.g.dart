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
      'authorName',
      'caption',
      'vendor',
      'createdAt',
      'status',
      'orderId',
      'orderNumber',
      'rejectionReason',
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
    authorName: $checkedConvert('authorName', (v) => v as String),
    caption: $checkedConvert('caption', (v) => v as String?),
    vendor: $checkedConvert(
      'vendor',
      (v) => v == null
          ? null
          : StoryVendorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$StoryResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: StoryResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    orderId: $checkedConvert('orderId', (v) => v as String?),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String?),
    rejectionReason: $checkedConvert('rejectionReason', (v) => v as String?),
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
      'authorName': instance.authorName,
      'caption': instance.caption,
      'vendor': instance.vendor?.toJson(),
      'createdAt': instance.createdAt.toIso8601String(),
      'status': _$StoryResponseDtoStatusEnumEnumMap[instance.status]!,
      'orderId': instance.orderId,
      'orderNumber': instance.orderNumber,
      'rejectionReason': instance.rejectionReason,
      'reviewedAt': instance.reviewedAt?.toIso8601String(),
    };

const _$StoryResponseDtoMediaKindEnumEnumMap = {
  StoryResponseDtoMediaKindEnum.photo: 'photo',
  StoryResponseDtoMediaKindEnum.video: 'video',
  StoryResponseDtoMediaKindEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$StoryResponseDtoStatusEnumEnumMap = {
  StoryResponseDtoStatusEnum.pending: 'pending',
  StoryResponseDtoStatusEnum.approved: 'approved',
  StoryResponseDtoStatusEnum.rejected: 'rejected',
  StoryResponseDtoStatusEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
