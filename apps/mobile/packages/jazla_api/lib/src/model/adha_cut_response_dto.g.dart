// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_cut_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaCutResponseDto _$AdhaCutResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdhaCutResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'name']);
      final val = AdhaCutResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert(
          'name',
          (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$AdhaCutResponseDtoToJson(AdhaCutResponseDto instance) =>
    <String, dynamic>{'id': instance.id, 'name': instance.name.toJson()};
