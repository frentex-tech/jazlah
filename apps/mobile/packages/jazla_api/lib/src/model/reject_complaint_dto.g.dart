// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reject_complaint_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RejectComplaintDto _$RejectComplaintDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('RejectComplaintDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['replyToCustomer']);
      final val = RejectComplaintDto(
        replyToCustomer: $checkedConvert('replyToCustomer', (v) => v as String),
        note: $checkedConvert('note', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$RejectComplaintDtoToJson(RejectComplaintDto instance) =>
    <String, dynamic>{
      'replyToCustomer': instance.replyToCustomer,
      'note': ?instance.note,
    };
