// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'localized_type_name_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LocalizedTypeNameResponseDto _$LocalizedTypeNameResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LocalizedTypeNameResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['ar', 'en']);
  final val = LocalizedTypeNameResponseDto(
    ar: $checkedConvert('ar', (v) => v as String),
    en: $checkedConvert('en', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$LocalizedTypeNameResponseDtoToJson(
  LocalizedTypeNameResponseDto instance,
) => <String, dynamic>{'ar': instance.ar, 'en': instance.en};
