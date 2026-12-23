// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_banner_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateBannerDto _$CreateBannerDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateBannerDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['imageArId', 'imageEnId']);
      final val = CreateBannerDto(
        imageArId: $checkedConvert('imageArId', (v) => v as String),
        imageEnId: $checkedConvert('imageEnId', (v) => v as String),
        phoneImageArId: $checkedConvert('phoneImageArId', (v) => v as String?),
        phoneImageEnId: $checkedConvert('phoneImageEnId', (v) => v as String?),
        link: $checkedConvert(
          'link',
          (v) =>
              v == null ? null : CmsLinkDto.fromJson(v as Map<String, dynamic>),
        ),
        startsAt: $checkedConvert(
          'startsAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        endsAt: $checkedConvert(
          'endsAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        sortOrder: $checkedConvert(
          'sortOrder',
          (v) => (v as num?)?.toInt() ?? 0,
        ),
        isActive: $checkedConvert('isActive', (v) => v as bool? ?? true),
      );
      return val;
    });

Map<String, dynamic> _$CreateBannerDtoToJson(CreateBannerDto instance) =>
    <String, dynamic>{
      'imageArId': instance.imageArId,
      'imageEnId': instance.imageEnId,
      'phoneImageArId': ?instance.phoneImageArId,
      'phoneImageEnId': ?instance.phoneImageEnId,
      'link': ?instance.link?.toJson(),
      'startsAt': ?instance.startsAt?.toIso8601String(),
      'endsAt': ?instance.endsAt?.toIso8601String(),
      'sortOrder': ?instance.sortOrder,
      'isActive': ?instance.isActive,
    };
