// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_booking_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitBookingResponseDto _$VisitBookingResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitBookingResponseDto', json, ($checkedConvert) {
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
      'vendor',
      'farm',
      'payment',
      'paymentExpiresAt',
      'freeCancelUntil',
      'allowedActions',
    ],
  );
  final val = VisitBookingResponseDto(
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
        _$VisitBookingResponseDtoPaidWithEnumEnumMap,
        v,
        unknownValue: VisitBookingResponseDtoPaidWithEnum.unknownDefaultOpenApi,
      ),
    ),
    feePaidAt: $checkedConvert(
      'feePaidAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    cancelledBy: $checkedConvert(
      'cancelledBy',
      (v) => $enumDecodeNullable(
        _$VisitBookingResponseDtoCancelledByEnumEnumMap,
        v,
        unknownValue:
            VisitBookingResponseDtoCancelledByEnum.unknownDefaultOpenApi,
      ),
    ),
    cancelReason: $checkedConvert('cancelReason', (v) => v as String?),
    refundHalalas: $checkedConvert('refundHalalas', (v) => v as num?),
    refundStatus: $checkedConvert(
      'refundStatus',
      (v) => $enumDecodeNullable(
        _$VisitBookingResponseDtoRefundStatusEnumEnumMap,
        v,
        unknownValue:
            VisitBookingResponseDtoRefundStatusEnum.unknownDefaultOpenApi,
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
    vendor: $checkedConvert(
      'vendor',
      (v) => VisitBookingVendorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    farm: $checkedConvert(
      'farm',
      (v) => v == null
          ? null
          : VisitFarmResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    payment: $checkedConvert(
      'payment',
      (v) => v == null
          ? null
          : PaymentResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    paymentExpiresAt: $checkedConvert(
      'paymentExpiresAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    freeCancelUntil: $checkedConvert(
      'freeCancelUntil',
      (v) => DateTime.parse(v as String),
    ),
    allowedActions: $checkedConvert(
      'allowedActions',
      (v) => (v as List<dynamic>)
          .map((e) => $enumDecode(_$VisitBookingCustomerActionEnumMap, e))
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

Map<String, dynamic> _$VisitBookingResponseDtoToJson(
  VisitBookingResponseDto instance,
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
  'paidWith': _$VisitBookingResponseDtoPaidWithEnumEnumMap[instance.paidWith],
  'feePaidAt': instance.feePaidAt?.toIso8601String(),
  'cancelledBy':
      _$VisitBookingResponseDtoCancelledByEnumEnumMap[instance.cancelledBy],
  'cancelReason': instance.cancelReason,
  'refundHalalas': instance.refundHalalas,
  'refundStatus':
      _$VisitBookingResponseDtoRefundStatusEnumEnumMap[instance.refundStatus],
  'bookedAt': instance.bookedAt?.toIso8601String(),
  'checkedInAt': instance.checkedInAt?.toIso8601String(),
  'completedAt': instance.completedAt?.toIso8601String(),
  'cancelledAt': instance.cancelledAt?.toIso8601String(),
  'noShowAt': instance.noShowAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
  'vendor': instance.vendor.toJson(),
  'farm': instance.farm?.toJson(),
  'payment': instance.payment?.toJson(),
  'paymentExpiresAt': instance.paymentExpiresAt?.toIso8601String(),
  'freeCancelUntil': instance.freeCancelUntil.toIso8601String(),
  'allowedActions': instance.allowedActions
      .map((e) => _$VisitBookingCustomerActionEnumMap[e]!)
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

const _$VisitBookingResponseDtoPaidWithEnumEnumMap = {
  VisitBookingResponseDtoPaidWithEnum.mada: 'mada',
  VisitBookingResponseDtoPaidWithEnum.card: 'card',
  VisitBookingResponseDtoPaidWithEnum.wallet: 'wallet',
  VisitBookingResponseDtoPaidWithEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$VisitBookingResponseDtoCancelledByEnumEnumMap = {
  VisitBookingResponseDtoCancelledByEnum.customer: 'customer',
  VisitBookingResponseDtoCancelledByEnum.vendor: 'vendor',
  VisitBookingResponseDtoCancelledByEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$VisitBookingResponseDtoRefundStatusEnumEnumMap = {
  VisitBookingResponseDtoRefundStatusEnum.pending: 'pending',
  VisitBookingResponseDtoRefundStatusEnum.refunded: 'refunded',
  VisitBookingResponseDtoRefundStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$VisitBookingCustomerActionEnumMap = {
  VisitBookingCustomerAction.pay: 'pay',
  VisitBookingCustomerAction.cancel: 'cancel',
  VisitBookingCustomerAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};
