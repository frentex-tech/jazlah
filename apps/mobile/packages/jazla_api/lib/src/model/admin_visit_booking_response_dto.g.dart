// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_visit_booking_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminVisitBookingResponseDto _$AdminVisitBookingResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminVisitBookingResponseDto', json, ($checkedConvert) {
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
      'vendor',
      'payment',
    ],
  );
  final val = AdminVisitBookingResponseDto(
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
        _$AdminVisitBookingResponseDtoPaidWithEnumEnumMap,
        v,
        unknownValue:
            AdminVisitBookingResponseDtoPaidWithEnum.unknownDefaultOpenApi,
      ),
    ),
    feePaidAt: $checkedConvert(
      'feePaidAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    cancelledBy: $checkedConvert(
      'cancelledBy',
      (v) => $enumDecodeNullable(
        _$AdminVisitBookingResponseDtoCancelledByEnumEnumMap,
        v,
        unknownValue:
            AdminVisitBookingResponseDtoCancelledByEnum.unknownDefaultOpenApi,
      ),
    ),
    cancelReason: $checkedConvert('cancelReason', (v) => v as String?),
    refundHalalas: $checkedConvert('refundHalalas', (v) => v as num?),
    refundStatus: $checkedConvert(
      'refundStatus',
      (v) => $enumDecodeNullable(
        _$AdminVisitBookingResponseDtoRefundStatusEnumEnumMap,
        v,
        unknownValue:
            AdminVisitBookingResponseDtoRefundStatusEnum.unknownDefaultOpenApi,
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
    vendor: $checkedConvert(
      'vendor',
      (v) => VisitBookingVendorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    payment: $checkedConvert(
      'payment',
      (v) => v == null
          ? null
          : PaymentResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminVisitBookingResponseDtoToJson(
  AdminVisitBookingResponseDto instance,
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
      _$AdminVisitBookingResponseDtoPaidWithEnumEnumMap[instance.paidWith],
  'feePaidAt': instance.feePaidAt?.toIso8601String(),
  'cancelledBy':
      _$AdminVisitBookingResponseDtoCancelledByEnumEnumMap[instance
          .cancelledBy],
  'cancelReason': instance.cancelReason,
  'refundHalalas': instance.refundHalalas,
  'refundStatus':
      _$AdminVisitBookingResponseDtoRefundStatusEnumEnumMap[instance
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
  'vendor': instance.vendor.toJson(),
  'payment': instance.payment?.toJson(),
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

const _$AdminVisitBookingResponseDtoPaidWithEnumEnumMap = {
  AdminVisitBookingResponseDtoPaidWithEnum.mada: 'mada',
  AdminVisitBookingResponseDtoPaidWithEnum.card: 'card',
  AdminVisitBookingResponseDtoPaidWithEnum.wallet: 'wallet',
  AdminVisitBookingResponseDtoPaidWithEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$AdminVisitBookingResponseDtoCancelledByEnumEnumMap = {
  AdminVisitBookingResponseDtoCancelledByEnum.customer: 'customer',
  AdminVisitBookingResponseDtoCancelledByEnum.vendor: 'vendor',
  AdminVisitBookingResponseDtoCancelledByEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$AdminVisitBookingResponseDtoRefundStatusEnumEnumMap = {
  AdminVisitBookingResponseDtoRefundStatusEnum.pending: 'pending',
  AdminVisitBookingResponseDtoRefundStatusEnum.refunded: 'refunded',
  AdminVisitBookingResponseDtoRefundStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$VisitBookingVendorActionEnumMap = {
  VisitBookingVendorAction.checkIn: 'check_in',
  VisitBookingVendorAction.noShow: 'no_show',
  VisitBookingVendorAction.cancel: 'cancel',
  VisitBookingVendorAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};
