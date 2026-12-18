// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_complaint_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateComplaintDto _$UpdateComplaintDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdateComplaintDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['priority']);
      final val = UpdateComplaintDto(
        priority: $checkedConvert(
          'priority',
          (v) => $enumDecode(
            _$UpdateComplaintDtoPriorityEnumEnumMap,
            v,
            unknownValue: UpdateComplaintDtoPriorityEnum.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$UpdateComplaintDtoToJson(UpdateComplaintDto instance) =>
    <String, dynamic>{
      'priority': _$UpdateComplaintDtoPriorityEnumEnumMap[instance.priority]!,
    };

const _$UpdateComplaintDtoPriorityEnumEnumMap = {
  UpdateComplaintDtoPriorityEnum.normal: 'normal',
  UpdateComplaintDtoPriorityEnum.urgent: 'urgent',
  UpdateComplaintDtoPriorityEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
