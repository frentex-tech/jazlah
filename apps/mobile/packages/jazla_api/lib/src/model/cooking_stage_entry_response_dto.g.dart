// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_stage_entry_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingStageEntryResponseDto _$CookingStageEntryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingStageEntryResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['stage', 'at']);
  final val = CookingStageEntryResponseDto(
    stage: $checkedConvert(
      'stage',
      (v) => $enumDecode(
        _$CookingStageEnumMap,
        v,
        unknownValue: CookingStage.unknownDefaultOpenApi,
      ),
    ),
    at: $checkedConvert(
      'at',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$CookingStageEntryResponseDtoToJson(
  CookingStageEntryResponseDto instance,
) => <String, dynamic>{
  'stage': _$CookingStageEnumMap[instance.stage]!,
  'at': instance.at?.toIso8601String(),
};

const _$CookingStageEnumMap = {
  CookingStage.preparing: 'preparing',
  CookingStage.atKitchen: 'at_kitchen',
  CookingStage.cooking: 'cooking',
  CookingStage.ready: 'ready',
  CookingStage.onTheWay: 'on_the_way',
  CookingStage.cancelled: 'cancelled',
  CookingStage.unknownDefaultOpenApi: 'unknown_default_open_api',
};
