// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adjust_points_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdjustPointsDto _$AdjustPointsDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdjustPointsDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['type', 'points', 'reason']);
      final val = AdjustPointsDto(
        type: $checkedConvert(
          'type',
          (v) => $enumDecode(
            _$AdjustPointsDtoTypeEnumEnumMap,
            v,
            unknownValue: AdjustPointsDtoTypeEnum.unknownDefaultOpenApi,
          ),
        ),
        points: $checkedConvert('points', (v) => (v as num).toInt()),
        reason: $checkedConvert('reason', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$AdjustPointsDtoToJson(AdjustPointsDto instance) =>
    <String, dynamic>{
      'type': _$AdjustPointsDtoTypeEnumEnumMap[instance.type]!,
      'points': instance.points,
      'reason': instance.reason,
    };

const _$AdjustPointsDtoTypeEnumEnumMap = {
  AdjustPointsDtoTypeEnum.credit: 'credit',
  AdjustPointsDtoTypeEnum.debit: 'debit',
  AdjustPointsDtoTypeEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
