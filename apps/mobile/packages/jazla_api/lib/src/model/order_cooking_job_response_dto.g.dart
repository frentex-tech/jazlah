// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_cooking_job_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderCookingJobResponseDto _$OrderCookingJobResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OrderCookingJobResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['stage', 'kitchenName', 'dueAt', 'stages', 'job'],
  );
  final val = OrderCookingJobResponseDto(
    stage: $checkedConvert(
      'stage',
      (v) => $enumDecode(
        _$CookingStageEnumMap,
        v,
        unknownValue: CookingStage.unknownDefaultOpenApi,
      ),
    ),
    kitchenName: $checkedConvert(
      'kitchenName',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    dueAt: $checkedConvert('dueAt', (v) => DateTime.parse(v as String)),
    stages: $checkedConvert(
      'stages',
      (v) => (v as List<dynamic>)
          .map(
            (e) => CookingStageEntryResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    job: $checkedConvert(
      'job',
      (v) => v == null
          ? null
          : AdminCookingJobResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$OrderCookingJobResponseDtoToJson(
  OrderCookingJobResponseDto instance,
) => <String, dynamic>{
  'stage': _$CookingStageEnumMap[instance.stage]!,
  'kitchenName': instance.kitchenName?.toJson(),
  'dueAt': instance.dueAt.toIso8601String(),
  'stages': instance.stages.map((e) => e.toJson()).toList(),
  'job': instance.job?.toJson(),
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
