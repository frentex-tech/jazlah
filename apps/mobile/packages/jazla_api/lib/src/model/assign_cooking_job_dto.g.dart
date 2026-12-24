// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'assign_cooking_job_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AssignCookingJobDto _$AssignCookingJobDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AssignCookingJobDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['kitchenId']);
      final val = AssignCookingJobDto(
        kitchenId: $checkedConvert('kitchenId', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$AssignCookingJobDtoToJson(
  AssignCookingJobDto instance,
) => <String, dynamic>{'kitchenId': instance.kitchenId};
