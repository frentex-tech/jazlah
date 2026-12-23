// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_occasion_summary_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminOccasionSummaryResponseDto _$AdminOccasionSummaryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminOccasionSummaryResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'status',
      'reviewReason',
      'type',
      'customer',
      'summary',
      'carcasses',
      'eventDate',
      'fulfilment',
      'city',
      'totalHalalas',
      'quoteExpiresAt',
      'balanceOverdue',
      'orderNumber',
      'createdAt',
    ],
  );
  final val = AdminOccasionSummaryResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$OccasionRequestStatusEnumMap,
        v,
        unknownValue: OccasionRequestStatus.unknownDefaultOpenApi,
      ),
    ),
    reviewReason: $checkedConvert(
      'reviewReason',
      (v) => $enumDecodeNullable(
        _$OccasionReviewReasonEnumMap,
        v,
        unknownValue: OccasionReviewReason.unknownDefaultOpenApi,
      ),
    ),
    type: $checkedConvert(
      'type',
      (v) => OccasionTypeRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    customer: $checkedConvert(
      'customer',
      (v) =>
          AdminOccasionCustomerResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    summary: $checkedConvert(
      'summary',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    carcasses: $checkedConvert('carcasses', (v) => (v as num).toInt()),
    eventDate: $checkedConvert('eventDate', (v) => DateTime.parse(v as String)),
    fulfilment: $checkedConvert(
      'fulfilment',
      (v) => $enumDecode(
        _$OccasionFulfilmentEnumMap,
        v,
        unknownValue: OccasionFulfilment.unknownDefaultOpenApi,
      ),
    ),
    city: $checkedConvert(
      'city',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    totalHalalas: $checkedConvert('totalHalalas', (v) => (v as num).toInt()),
    quoteExpiresAt: $checkedConvert(
      'quoteExpiresAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    balanceOverdue: $checkedConvert('balanceOverdue', (v) => v as bool),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String?),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$AdminOccasionSummaryResponseDtoToJson(
  AdminOccasionSummaryResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'status': _$OccasionRequestStatusEnumMap[instance.status]!,
  'reviewReason': _$OccasionReviewReasonEnumMap[instance.reviewReason],
  'type': instance.type.toJson(),
  'customer': instance.customer.toJson(),
  'summary': instance.summary.toJson(),
  'carcasses': instance.carcasses,
  'eventDate': instance.eventDate.toIso8601String(),
  'fulfilment': _$OccasionFulfilmentEnumMap[instance.fulfilment]!,
  'city': instance.city?.toJson(),
  'totalHalalas': instance.totalHalalas,
  'quoteExpiresAt': instance.quoteExpiresAt?.toIso8601String(),
  'balanceOverdue': instance.balanceOverdue,
  'orderNumber': instance.orderNumber,
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$OccasionRequestStatusEnumMap = {
  OccasionRequestStatus.needsQuote: 'needs_quote',
  OccasionRequestStatus.quoted: 'quoted',
  OccasionRequestStatus.accepted: 'accepted',
  OccasionRequestStatus.depositPaid: 'deposit_paid',
  OccasionRequestStatus.scheduled: 'scheduled',
  OccasionRequestStatus.fulfilled: 'fulfilled',
  OccasionRequestStatus.cancelled: 'cancelled',
  OccasionRequestStatus.expired: 'expired',
  OccasionRequestStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionReviewReasonEnumMap = {
  OccasionReviewReason.carcasses: 'carcasses',
  OccasionReviewReason.amount: 'amount',
  OccasionReviewReason.notes: 'notes',
  OccasionReviewReason.changeRequest: 'change_request',
  OccasionReviewReason.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionFulfilmentEnumMap = {
  OccasionFulfilment.delivery: 'delivery',
  OccasionFulfilment.pickup: 'pickup',
  OccasionFulfilment.unknownDefaultOpenApi: 'unknown_default_open_api',
};
