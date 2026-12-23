// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_banner_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicBannerResponseDto _$PublicBannerResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicBannerResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'imageArUrl',
      'imageEnUrl',
      'phoneImageArUrl',
      'phoneImageEnUrl',
      'link',
    ],
  );
  final val = PublicBannerResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    imageArUrl: $checkedConvert('imageArUrl', (v) => v as String),
    imageEnUrl: $checkedConvert('imageEnUrl', (v) => v as String),
    phoneImageArUrl: $checkedConvert('phoneImageArUrl', (v) => v as String?),
    phoneImageEnUrl: $checkedConvert('phoneImageEnUrl', (v) => v as String?),
    link: $checkedConvert(
      'link',
      (v) => v == null
          ? null
          : CmsLinkResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$PublicBannerResponseDtoToJson(
  PublicBannerResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'imageArUrl': instance.imageArUrl,
  'imageEnUrl': instance.imageEnUrl,
  'phoneImageArUrl': instance.phoneImageArUrl,
  'phoneImageEnUrl': instance.phoneImageEnUrl,
  'link': instance.link?.toJson(),
};
