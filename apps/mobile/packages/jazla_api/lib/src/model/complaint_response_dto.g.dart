// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'complaint_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ComplaintResponseDto _$ComplaintResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ComplaintResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'orderId',
      'orderNumber',
      'reason',
      'text',
      'photoUrls',
      'status',
      'replyToCustomer',
      'refundHalalas',
      'refundDestination',
      'createdAt',
      'resolvedAt',
    ],
  );
  final val = ComplaintResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    orderId: $checkedConvert('orderId', (v) => v as String),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String),
    reason: $checkedConvert(
      'reason',
      (v) => $enumDecode(
        _$ComplaintResponseDtoReasonEnumEnumMap,
        v,
        unknownValue: ComplaintResponseDtoReasonEnum.unknownDefaultOpenApi,
      ),
    ),
    text: $checkedConvert('text', (v) => v as String),
    photoUrls: $checkedConvert(
      'photoUrls',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$ComplaintResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: ComplaintResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    replyToCustomer: $checkedConvert('replyToCustomer', (v) => v as String?),
    refundHalalas: $checkedConvert('refundHalalas', (v) => (v as num).toInt()),
    refundDestination: $checkedConvert(
      'refundDestination',
      (v) => $enumDecodeNullable(
        _$ComplaintResponseDtoRefundDestinationEnumEnumMap,
        v,
        unknownValue:
            ComplaintResponseDtoRefundDestinationEnum.unknownDefaultOpenApi,
      ),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    resolvedAt: $checkedConvert(
      'resolvedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$ComplaintResponseDtoToJson(
  ComplaintResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'orderId': instance.orderId,
  'orderNumber': instance.orderNumber,
  'reason': _$ComplaintResponseDtoReasonEnumEnumMap[instance.reason]!,
  'text': instance.text,
  'photoUrls': instance.photoUrls,
  'status': _$ComplaintResponseDtoStatusEnumEnumMap[instance.status]!,
  'replyToCustomer': instance.replyToCustomer,
  'refundHalalas': instance.refundHalalas,
  'refundDestination':
      _$ComplaintResponseDtoRefundDestinationEnumEnumMap[instance
          .refundDestination],
  'createdAt': instance.createdAt.toIso8601String(),
  'resolvedAt': instance.resolvedAt?.toIso8601String(),
};

const _$ComplaintResponseDtoReasonEnumEnumMap = {
  ComplaintResponseDtoReasonEnum.quality: 'quality',
  ComplaintResponseDtoReasonEnum.missing: 'missing',
  ComplaintResponseDtoReasonEnum.wrong: 'wrong',
  ComplaintResponseDtoReasonEnum.late_: 'late',
  ComplaintResponseDtoReasonEnum.other: 'other',
  ComplaintResponseDtoReasonEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$ComplaintResponseDtoStatusEnumEnumMap = {
  ComplaintResponseDtoStatusEnum.pending: 'pending',
  ComplaintResponseDtoStatusEnum.resolved: 'resolved',
  ComplaintResponseDtoStatusEnum.rejected: 'rejected',
  ComplaintResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$ComplaintResponseDtoRefundDestinationEnumEnumMap = {
  ComplaintResponseDtoRefundDestinationEnum.card: 'card',
  ComplaintResponseDtoRefundDestinationEnum.wallet: 'wallet',
  ComplaintResponseDtoRefundDestinationEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
