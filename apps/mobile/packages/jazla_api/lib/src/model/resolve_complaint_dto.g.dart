// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'resolve_complaint_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ResolveComplaintDto _$ResolveComplaintDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ResolveComplaintDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['refundHalalas', 'replyToCustomer']);
  final val = ResolveComplaintDto(
    refundHalalas: $checkedConvert('refundHalalas', (v) => (v as num).toInt()),
    destination: $checkedConvert(
      'destination',
      (v) => $enumDecodeNullable(
        _$ResolveComplaintDtoDestinationEnumEnumMap,
        v,
        unknownValue: ResolveComplaintDtoDestinationEnum.unknownDefaultOpenApi,
      ),
    ),
    replyToCustomer: $checkedConvert('replyToCustomer', (v) => v as String),
    note: $checkedConvert('note', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ResolveComplaintDtoToJson(
  ResolveComplaintDto instance,
) => <String, dynamic>{
  'refundHalalas': instance.refundHalalas,
  'destination':
      ?_$ResolveComplaintDtoDestinationEnumEnumMap[instance.destination],
  'replyToCustomer': instance.replyToCustomer,
  'note': ?instance.note,
};

const _$ResolveComplaintDtoDestinationEnumEnumMap = {
  ResolveComplaintDtoDestinationEnum.card: 'card',
  ResolveComplaintDtoDestinationEnum.wallet: 'wallet',
  ResolveComplaintDtoDestinationEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
