// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'banner_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BannerResponseDto _$BannerResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('BannerResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'imageArId',
      'imageEnId',
      'imageArUrl',
      'imageEnUrl',
      'phoneImageArId',
      'phoneImageEnId',
      'phoneImageArUrl',
      'phoneImageEnUrl',
      'link',
      'startsAt',
      'endsAt',
      'sortOrder',
      'isActive',
      'isLive',
      'createdAt',
    ],
  );
  final val = BannerResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    imageArId: $checkedConvert('imageArId', (v) => v as String),
    imageEnId: $checkedConvert('imageEnId', (v) => v as String),
    imageArUrl: $checkedConvert('imageArUrl', (v) => v as String?),
    imageEnUrl: $checkedConvert('imageEnUrl', (v) => v as String?),
    phoneImageArId: $checkedConvert('phoneImageArId', (v) => v as String?),
    phoneImageEnId: $checkedConvert('phoneImageEnId', (v) => v as String?),
    phoneImageArUrl: $checkedConvert('phoneImageArUrl', (v) => v as String?),
    phoneImageEnUrl: $checkedConvert('phoneImageEnUrl', (v) => v as String?),
    link: $checkedConvert(
      'link',
      (v) => v == null
          ? null
          : CmsLinkResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    startsAt: $checkedConvert(
      'startsAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    endsAt: $checkedConvert(
      'endsAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    sortOrder: $checkedConvert('sortOrder', (v) => (v as num).toInt()),
    isActive: $checkedConvert('isActive', (v) => v as bool),
    isLive: $checkedConvert('isLive', (v) => v as bool),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$BannerResponseDtoToJson(BannerResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'imageArId': instance.imageArId,
      'imageEnId': instance.imageEnId,
      'imageArUrl': instance.imageArUrl,
      'imageEnUrl': instance.imageEnUrl,
      'phoneImageArId': instance.phoneImageArId,
      'phoneImageEnId': instance.phoneImageEnId,
      'phoneImageArUrl': instance.phoneImageArUrl,
      'phoneImageEnUrl': instance.phoneImageEnUrl,
      'link': instance.link?.toJson(),
      'startsAt': instance.startsAt?.toIso8601String(),
      'endsAt': instance.endsAt?.toIso8601String(),
      'sortOrder': instance.sortOrder,
      'isActive': instance.isActive,
      'isLive': instance.isLive,
      'createdAt': instance.createdAt.toIso8601String(),
    };
