// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'assign_complaint_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AssignComplaintDto _$AssignComplaintDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AssignComplaintDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['staffUserId']);
      final val = AssignComplaintDto(
        staffUserId: $checkedConvert('staffUserId', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$AssignComplaintDtoToJson(AssignComplaintDto instance) =>
    <String, dynamic>{'staffUserId': instance.staffUserId};
