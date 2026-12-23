// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_cook_option_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicCookOptionResponseDto _$PublicCookOptionResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicCookOptionResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['dishId', 'name', 'servesPeople', 'extraPriceHalalas'],
  );
  final val = PublicCookOptionResponseDto(
    dishId: $checkedConvert('dishId', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    servesPeople: $checkedConvert('servesPeople', (v) => v as num),
    extraPriceHalalas: $checkedConvert('extraPriceHalalas', (v) => v as num),
  );
  return val;
});

Map<String, dynamic> _$PublicCookOptionResponseDtoToJson(
  PublicCookOptionResponseDto instance,
) => <String, dynamic>{
  'dishId': instance.dishId,
  'name': instance.name.toJson(),
  'servesPeople': instance.servesPeople,
  'extraPriceHalalas': instance.extraPriceHalalas,
};
