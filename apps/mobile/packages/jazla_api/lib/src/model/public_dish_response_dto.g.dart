// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_dish_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicDishResponseDto _$PublicDishResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicDishResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'servesPeople']);
  final val = PublicDishResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    servesPeople: $checkedConvert('servesPeople', (v) => v as num),
  );
  return val;
});

Map<String, dynamic> _$PublicDishResponseDtoToJson(
  PublicDishResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name.toJson(),
  'servesPeople': instance.servesPeople,
};
