// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cod_outstanding_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CodOutstandingResponseDto _$CodOutstandingResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CodOutstandingResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['totalHalalas', 'items']);
  final val = CodOutstandingResponseDto(
    totalHalalas: $checkedConvert('totalHalalas', (v) => (v as num).toInt()),
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => CodOutstandingItemResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CodOutstandingResponseDtoToJson(
  CodOutstandingResponseDto instance,
) => <String, dynamic>{
  'totalHalalas': instance.totalHalalas,
  'items': instance.items.map((e) => e.toJson()).toList(),
};
