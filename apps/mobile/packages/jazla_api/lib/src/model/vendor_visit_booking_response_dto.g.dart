// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_visit_booking_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorVisitBookingResponseDto _$VendorVisitBookingResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorVisitBookingResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'status',
      'date',
      'start',
      'end',
      'startsAt',
      'endsAt',
      'visitors',
      'feeHalalas',
      'feeCreditAvailable',
      'feeCreditHalalas',
      'paidWith',
      'feePaidAt',
      'cancelledBy',
      'cancelReason',
      'refundHalalas',
      'refundStatus',
      'bookedAt',
      'checkedInAt',
      'completedAt',
      'cancelledAt',
      'noShowAt',
      'createdAt',
      'customer',
      'feePaid',
      'allowedActions',
    ],
  );
  final val = VendorVisitBookingResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$VisitBookingStatusEnumMap,
        v,
        unknownValue: VisitBookingStatus.unknownDefaultOpenApi,
      ),
    ),
    date: $checkedConvert('date', (v) => DateTime.parse(v as String)),
    start: $checkedConvert('start', (v) => v as String),
    end: $checkedConvert('end', (v) => v as String),
    startsAt: $checkedConvert('startsAt', (v) => DateTime.parse(v as String)),
    endsAt: $checkedConvert('endsAt', (v) => DateTime.parse(v as String)),
    visitors: $checkedConvert('visitors', (v) => v as num),
    feeHalalas: $checkedConvert('feeHalalas', (v) => v as num),
    feeCreditAvailable: $checkedConvert('feeCreditAvailable', (v) => v as bool),
    feeCreditHalalas: $checkedConvert('feeCreditHalalas', (v) => v as num),
    paidWith: $checkedConvert(
      'paidWith',
      (v) => $enumDecodeNullable(
        _$VendorVisitBookingResponseDtoPaidWithEnumEnumMap,
        v,
        unknownValue:
            VendorVisitBookingResponseDtoPaidWithEnum.unknownDefaultOpenApi,
      ),
    ),
    feePaidAt: $checkedConvert(
      'feePaidAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    cancelledBy: $checkedConvert(
      'cancelledBy',
      (v) => $enumDecodeNullable(
        _$VendorVisitBookingResponseDtoCancelledByEnumEnumMap,
        v,
        unknownValue:
            VendorVisitBookingResponseDtoCancelledByEnum.unknownDefaultOpenApi,
      ),
    ),
    cancelReason: $checkedConvert('cancelReason', (v) => v as String?),
    refundHalalas: $checkedConvert('refundHalalas', (v) => v as num?),
    refundStatus: $checkedConvert(
      'refundStatus',
      (v) => $enumDecodeNullable(
        _$VendorVisitBookingResponseDtoRefundStatusEnumEnumMap,
        v,
        unknownValue:
            VendorVisitBookingResponseDtoRefundStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    bookedAt: $checkedConvert(
      'bookedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    checkedInAt: $checkedConvert(
      'checkedInAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    completedAt: $checkedConvert(
      'completedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    cancelledAt: $checkedConvert(
      'cancelledAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    noShowAt: $checkedConvert(
      'noShowAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    customer: $checkedConvert(
      'customer',
      (v) =>
          VisitBookingCustomerResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    feePaid: $checkedConvert('feePaid', (v) => v as bool),
    allowedActions: $checkedConvert(
      'allowedActions',
      (v) => (v as List<dynamic>)
          .map((e) => $enumDecode(_$VisitBookingVendorActionEnumMap, e))
          .toList(),
    ),
    animals: $checkedConvert(
      'animals',
      (v) => (v as List<dynamic>?)
          ?.map(
            (e) => VisitBookingAnimalResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$VendorVisitBookingResponseDtoToJson(
  VendorVisitBookingResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'status': _$VisitBookingStatusEnumMap[instance.status]!,
  'date': instance.date.toIso8601String(),
  'start': instance.start,
  'end': instance.end,
  'startsAt': instance.startsAt.toIso8601String(),
  'endsAt': instance.endsAt.toIso8601String(),
  'visitors': instance.visitors,
  'feeHalalas': instance.feeHalalas,
  'feeCreditAvailable': instance.feeCreditAvailable,
  'feeCreditHalalas': instance.feeCreditHalalas,
  'paidWith':
      _$VendorVisitBookingResponseDtoPaidWithEnumEnumMap[instance.paidWith],
  'feePaidAt': instance.feePaidAt?.toIso8601String(),
  'cancelledBy':
      _$VendorVisitBookingResponseDtoCancelledByEnumEnumMap[instance
          .cancelledBy],
  'cancelReason': instance.cancelReason,
  'refundHalalas': instance.refundHalalas,
  'refundStatus':
      _$VendorVisitBookingResponseDtoRefundStatusEnumEnumMap[instance
          .refundStatus],
  'bookedAt': instance.bookedAt?.toIso8601String(),
  'checkedInAt': instance.checkedInAt?.toIso8601String(),
  'completedAt': instance.completedAt?.toIso8601String(),
  'cancelledAt': instance.cancelledAt?.toIso8601String(),
  'noShowAt': instance.noShowAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
  'customer': instance.customer.toJson(),
  'feePaid': instance.feePaid,
  'allowedActions': instance.allowedActions
      .map((e) => _$VisitBookingVendorActionEnumMap[e]!)
      .toList(),
  'animals': ?instance.animals?.map((e) => e.toJson()).toList(),
};

const _$VisitBookingStatusEnumMap = {
  VisitBookingStatus.pendingPayment: 'pending_payment',
  VisitBookingStatus.booked: 'booked',
  VisitBookingStatus.checkedIn: 'checked_in',
  VisitBookingStatus.completed: 'completed',
  VisitBookingStatus.cancelled: 'cancelled',
  VisitBookingStatus.noShow: 'no_show',
  VisitBookingStatus.expired: 'expired',
  VisitBookingStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$VendorVisitBookingResponseDtoPaidWithEnumEnumMap = {
  VendorVisitBookingResponseDtoPaidWithEnum.mada: 'mada',
  VendorVisitBookingResponseDtoPaidWithEnum.card: 'card',
  VendorVisitBookingResponseDtoPaidWithEnum.wallet: 'wallet',
  VendorVisitBookingResponseDtoPaidWithEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$VendorVisitBookingResponseDtoCancelledByEnumEnumMap = {
  VendorVisitBookingResponseDtoCancelledByEnum.customer: 'customer',
  VendorVisitBookingResponseDtoCancelledByEnum.vendor: 'vendor',
  VendorVisitBookingResponseDtoCancelledByEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$VendorVisitBookingResponseDtoRefundStatusEnumEnumMap = {
  VendorVisitBookingResponseDtoRefundStatusEnum.pending: 'pending',
  VendorVisitBookingResponseDtoRefundStatusEnum.refunded: 'refunded',
  VendorVisitBookingResponseDtoRefundStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$VisitBookingVendorActionEnumMap = {
  VisitBookingVendorAction.checkIn: 'check_in',
  VisitBookingVendorAction.noShow: 'no_show',
  VisitBookingVendorAction.cancel: 'cancel',
  VisitBookingVendorAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};
