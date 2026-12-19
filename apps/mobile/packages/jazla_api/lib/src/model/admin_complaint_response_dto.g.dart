// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_complaint_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminComplaintResponseDto _$AdminComplaintResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminComplaintResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'reason',
      'priority',
      'status',
      'text',
      'photoUrls',
      'customer',
      'order',
      'assignee',
      'replyToCustomer',
      'note',
      'refundHalalas',
      'refundDestination',
      'createdAt',
      'resolvedAt',
      'resolvedBy',
    ],
  );
  final val = AdminComplaintResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    reason: $checkedConvert(
      'reason',
      (v) => $enumDecode(
        _$AdminComplaintResponseDtoReasonEnumEnumMap,
        v,
        unknownValue: AdminComplaintResponseDtoReasonEnum.unknownDefaultOpenApi,
      ),
    ),
    priority: $checkedConvert(
      'priority',
      (v) => $enumDecode(
        _$AdminComplaintResponseDtoPriorityEnumEnumMap,
        v,
        unknownValue:
            AdminComplaintResponseDtoPriorityEnum.unknownDefaultOpenApi,
      ),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$AdminComplaintResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: AdminComplaintResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    text: $checkedConvert('text', (v) => v as String),
    photoUrls: $checkedConvert(
      'photoUrls',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
    customer: $checkedConvert(
      'customer',
      (v) => ComplaintCustomerResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    order: $checkedConvert(
      'order',
      (v) => ComplaintOrderResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    assignee: $checkedConvert(
      'assignee',
      (v) => v == null
          ? null
          : ComplaintAssigneeResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    replyToCustomer: $checkedConvert('replyToCustomer', (v) => v as String?),
    note: $checkedConvert('note', (v) => v as String?),
    refundHalalas: $checkedConvert('refundHalalas', (v) => (v as num).toInt()),
    refundDestination: $checkedConvert(
      'refundDestination',
      (v) => $enumDecodeNullable(
        _$AdminComplaintResponseDtoRefundDestinationEnumEnumMap,
        v,
        unknownValue: AdminComplaintResponseDtoRefundDestinationEnum
            .unknownDefaultOpenApi,
      ),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    resolvedAt: $checkedConvert(
      'resolvedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    resolvedBy: $checkedConvert(
      'resolvedBy',
      (v) => v == null
          ? null
          : ComplaintAssigneeResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminComplaintResponseDtoToJson(
  AdminComplaintResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'reason': _$AdminComplaintResponseDtoReasonEnumEnumMap[instance.reason]!,
  'priority':
      _$AdminComplaintResponseDtoPriorityEnumEnumMap[instance.priority]!,
  'status': _$AdminComplaintResponseDtoStatusEnumEnumMap[instance.status]!,
  'text': instance.text,
  'photoUrls': instance.photoUrls,
  'customer': instance.customer.toJson(),
  'order': instance.order.toJson(),
  'assignee': instance.assignee?.toJson(),
  'replyToCustomer': instance.replyToCustomer,
  'note': instance.note,
  'refundHalalas': instance.refundHalalas,
  'refundDestination':
      _$AdminComplaintResponseDtoRefundDestinationEnumEnumMap[instance
          .refundDestination],
  'createdAt': instance.createdAt.toIso8601String(),
  'resolvedAt': instance.resolvedAt?.toIso8601String(),
  'resolvedBy': instance.resolvedBy?.toJson(),
};

const _$AdminComplaintResponseDtoReasonEnumEnumMap = {
  AdminComplaintResponseDtoReasonEnum.productQuality: 'product_quality',
  AdminComplaintResponseDtoReasonEnum.missingItems: 'missing_items',
  AdminComplaintResponseDtoReasonEnum.lateDelivery: 'late_delivery',
  AdminComplaintResponseDtoReasonEnum.other: 'other',
  AdminComplaintResponseDtoReasonEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$AdminComplaintResponseDtoPriorityEnumEnumMap = {
  AdminComplaintResponseDtoPriorityEnum.normal: 'normal',
  AdminComplaintResponseDtoPriorityEnum.urgent: 'urgent',
  AdminComplaintResponseDtoPriorityEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$AdminComplaintResponseDtoStatusEnumEnumMap = {
  AdminComplaintResponseDtoStatusEnum.pending: 'pending',
  AdminComplaintResponseDtoStatusEnum.resolved: 'resolved',
  AdminComplaintResponseDtoStatusEnum.rejected: 'rejected',
  AdminComplaintResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$AdminComplaintResponseDtoRefundDestinationEnumEnumMap = {
  AdminComplaintResponseDtoRefundDestinationEnum.card: 'card',
  AdminComplaintResponseDtoRefundDestinationEnum.wallet: 'wallet',
  AdminComplaintResponseDtoRefundDestinationEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
