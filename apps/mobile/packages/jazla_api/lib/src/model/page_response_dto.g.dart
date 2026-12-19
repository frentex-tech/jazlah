// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PageResponseDto _$PageResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PageResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'slug',
          'contentAr',
          'contentEn',
          'version',
          'updatedAt',
        ],
      );
      final val = PageResponseDto(
        slug: $checkedConvert(
          'slug',
          (v) => $enumDecode(
            _$PageResponseDtoSlugEnumEnumMap,
            v,
            unknownValue: PageResponseDtoSlugEnum.unknownDefaultOpenApi,
          ),
        ),
        contentAr: $checkedConvert('contentAr', (v) => v as String),
        contentEn: $checkedConvert('contentEn', (v) => v as String),
        version: $checkedConvert('version', (v) => (v as num).toInt()),
        updatedAt: $checkedConvert(
          'updatedAt',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PageResponseDtoToJson(PageResponseDto instance) =>
    <String, dynamic>{
      'slug': _$PageResponseDtoSlugEnumEnumMap[instance.slug]!,
      'contentAr': instance.contentAr,
      'contentEn': instance.contentEn,
      'version': instance.version,
      'updatedAt': instance.updatedAt.toIso8601String(),
    };

const _$PageResponseDtoSlugEnumEnumMap = {
  PageResponseDtoSlugEnum.terms: 'terms',
  PageResponseDtoSlugEnum.privacy: 'privacy',
  PageResponseDtoSlugEnum.faq: 'faq',
  PageResponseDtoSlugEnum.about: 'about',
  PageResponseDtoSlugEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
