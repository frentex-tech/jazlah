// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_popup_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicPopupResponseDto _$PublicPopupResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicPopupResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'titleAr',
      'titleEn',
      'bodyAr',
      'bodyEn',
      'imageUrl',
      'link',
      'frequency',
    ],
  );
  final val = PublicPopupResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    titleAr: $checkedConvert('titleAr', (v) => v as String),
    titleEn: $checkedConvert('titleEn', (v) => v as String),
    bodyAr: $checkedConvert('bodyAr', (v) => v as String),
    bodyEn: $checkedConvert('bodyEn', (v) => v as String),
    imageUrl: $checkedConvert('imageUrl', (v) => v as String?),
    link: $checkedConvert(
      'link',
      (v) => v == null
          ? null
          : CmsLinkResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    frequency: $checkedConvert(
      'frequency',
      (v) => $enumDecode(
        _$PublicPopupResponseDtoFrequencyEnumEnumMap,
        v,
        unknownValue: PublicPopupResponseDtoFrequencyEnum.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$PublicPopupResponseDtoToJson(
  PublicPopupResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'titleAr': instance.titleAr,
  'titleEn': instance.titleEn,
  'bodyAr': instance.bodyAr,
  'bodyEn': instance.bodyEn,
  'imageUrl': instance.imageUrl,
  'link': instance.link?.toJson(),
  'frequency':
      _$PublicPopupResponseDtoFrequencyEnumEnumMap[instance.frequency]!,
};

const _$PublicPopupResponseDtoFrequencyEnumEnumMap = {
  PublicPopupResponseDtoFrequencyEnum.once: 'once',
  PublicPopupResponseDtoFrequencyEnum.daily: 'daily',
  PublicPopupResponseDtoFrequencyEnum.everyOpen: 'every_open',
  PublicPopupResponseDtoFrequencyEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
