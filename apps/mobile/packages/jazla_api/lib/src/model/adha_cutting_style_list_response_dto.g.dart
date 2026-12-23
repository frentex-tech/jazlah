// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_cutting_style_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaCuttingStyleListResponseDto _$AdhaCuttingStyleListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaCuttingStyleListResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = AdhaCuttingStyleListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => AdhaCutResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdhaCuttingStyleListResponseDtoToJson(
  AdhaCuttingStyleListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
