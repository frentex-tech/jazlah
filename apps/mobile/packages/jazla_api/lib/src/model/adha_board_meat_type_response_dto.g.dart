// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_board_meat_type_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaBoardMeatTypeResponseDto _$AdhaBoardMeatTypeResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaBoardMeatTypeResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['meatTypeId', 'name', 'count']);
  final val = AdhaBoardMeatTypeResponseDto(
    meatTypeId: $checkedConvert('meatTypeId', (v) => v as String?),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    count: $checkedConvert('count', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$AdhaBoardMeatTypeResponseDtoToJson(
  AdhaBoardMeatTypeResponseDto instance,
) => <String, dynamic>{
  'meatTypeId': instance.meatTypeId,
  'name': instance.name.toJson(),
  'count': instance.count,
};
