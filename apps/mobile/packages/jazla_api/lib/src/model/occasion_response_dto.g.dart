// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionResponseDto _$OccasionResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'status',
      'type',
      'summary',
      'hostName',
      'guestCount',
      'carcasses',
      'eventDate',
      'window',
      'fulfilment',
      'address',
      'city',
      'pickupPoint',
      'locationNote',
      'notes',
      'lines',
      'breakdown',
      'estimateHalalas',
      'quotedHalalas',
      'totalHalalas',
      'vatHalalas',
      'reviewReason',
      'changeRequestNote',
      'quote',
      'quoteExpiresAt',
      'depositPct',
      'depositHalalas',
      'balanceHalalas',
      'balanceOpensAt',
      'balanceDueAt',
      'balanceMethod',
      'payments',
      'paidHalalas',
      'balanceStatus',
      'paymentMethods',
      'refunds',
      'refundOnCancelHalalas',
      'allowedActions',
      'orderId',
      'orderNumber',
      'cancelledBy',
      'cancelReason',
      'timeline',
      'createdAt',
      'updatedAt',
    ],
  );
  final val = OccasionResponseDto(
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
    type: $checkedConvert(
      'type',
      (v) => OccasionTypeRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    summary: $checkedConvert(
      'summary',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    hostName: $checkedConvert('hostName', (v) => v as String),
    guestCount: $checkedConvert('guestCount', (v) => (v as num?)?.toInt()),
    carcasses: $checkedConvert('carcasses', (v) => (v as num).toInt()),
    eventDate: $checkedConvert('eventDate', (v) => v as String),
    window: $checkedConvert(
      'window',
      (v) => TimeWindowDto.fromJson(v as Map<String, dynamic>),
    ),
    fulfilment: $checkedConvert(
      'fulfilment',
      (v) => $enumDecode(
        _$OccasionFulfilmentEnumMap,
        v,
        unknownValue: OccasionFulfilment.unknownDefaultOpenApi,
      ),
    ),
    address: $checkedConvert(
      'address',
      (v) => v == null
          ? null
          : OccasionAddressResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    city: $checkedConvert(
      'city',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    pickupPoint: $checkedConvert(
      'pickupPoint',
      (v) => v == null
          ? null
          : OccasionPickupPointResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    locationNote: $checkedConvert('locationNote', (v) => v as String?),
    notes: $checkedConvert('notes', (v) => v as String?),
    lines: $checkedConvert(
      'lines',
      (v) => (v as List<dynamic>)
          .map(
            (e) => OccasionLineResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    breakdown: $checkedConvert(
      'breakdown',
      (v) => (v as List<dynamic>)
          .map(
            (e) => OccasionBreakdownEntryResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    estimateHalalas: $checkedConvert(
      'estimateHalalas',
      (v) => (v as num).toInt(),
    ),
    quotedHalalas: $checkedConvert(
      'quotedHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    totalHalalas: $checkedConvert('totalHalalas', (v) => (v as num).toInt()),
    vatHalalas: $checkedConvert('vatHalalas', (v) => (v as num).toInt()),
    reviewReason: $checkedConvert(
      'reviewReason',
      (v) => $enumDecodeNullable(
        _$OccasionReviewReasonEnumMap,
        v,
        unknownValue: OccasionReviewReason.unknownDefaultOpenApi,
      ),
    ),
    changeRequestNote: $checkedConvert(
      'changeRequestNote',
      (v) => v as String?,
    ),
    quote: $checkedConvert(
      'quote',
      (v) => v == null
          ? null
          : OccasionQuoteResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    quoteExpiresAt: $checkedConvert(
      'quoteExpiresAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    depositPct: $checkedConvert('depositPct', (v) => (v as num?)?.toInt()),
    depositHalalas: $checkedConvert(
      'depositHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    balanceHalalas: $checkedConvert(
      'balanceHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    linkedAnimal: $checkedConvert(
      'linkedAnimal',
      (v) => v == null
          ? null
          : OccasionLinkedAnimalResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    prepaidHalalas: $checkedConvert(
      'prepaidHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    depositDueHalalas: $checkedConvert(
      'depositDueHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    balanceDueHalalas: $checkedConvert(
      'balanceDueHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    balanceOpensAt: $checkedConvert(
      'balanceOpensAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    balanceDueAt: $checkedConvert(
      'balanceDueAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    balanceMethod: $checkedConvert(
      'balanceMethod',
      (v) => $enumDecodeNullable(
        _$OccasionBalanceMethodEnumMap,
        v,
        unknownValue: OccasionBalanceMethod.unknownDefaultOpenApi,
      ),
    ),
    payments: $checkedConvert(
      'payments',
      (v) => (v as List<dynamic>)
          .map(
            (e) => OccasionPaymentPartResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    paidHalalas: $checkedConvert('paidHalalas', (v) => (v as num).toInt()),
    balanceStatus: $checkedConvert(
      'balanceStatus',
      (v) => $enumDecodeNullable(
        _$OccasionPaymentPartStatusEnumMap,
        v,
        unknownValue: OccasionPaymentPartStatus.unknownDefaultOpenApi,
      ),
    ),
    paymentMethods: $checkedConvert(
      'paymentMethods',
      (v) => (v as List<dynamic>)
          .map((e) => $enumDecode(_$OccasionPaymentMethodEnumMap, e))
          .toList(),
    ),
    refunds: $checkedConvert(
      'refunds',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                OccasionRefundResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    refundOnCancelHalalas: $checkedConvert(
      'refundOnCancelHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    allowedActions: $checkedConvert(
      'allowedActions',
      (v) => (v as List<dynamic>)
          .map((e) => $enumDecode(_$OccasionCustomerActionEnumMap, e))
          .toList(),
    ),
    orderId: $checkedConvert('orderId', (v) => v as String?),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String?),
    cancelledBy: $checkedConvert(
      'cancelledBy',
      (v) => $enumDecodeNullable(
        _$OccasionActorTypeEnumMap,
        v,
        unknownValue: OccasionActorType.unknownDefaultOpenApi,
      ),
    ),
    cancelReason: $checkedConvert('cancelReason', (v) => v as String?),
    timeline: $checkedConvert(
      'timeline',
      (v) => (v as List<dynamic>)
          .map(
            (e) => OccasionTimelineEntryResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$OccasionResponseDtoToJson(
  OccasionResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'status': _$OccasionRequestStatusEnumMap[instance.status]!,
  'type': instance.type.toJson(),
  'summary': instance.summary.toJson(),
  'hostName': instance.hostName,
  'guestCount': instance.guestCount,
  'carcasses': instance.carcasses,
  'eventDate': instance.eventDate,
  'window': instance.window.toJson(),
  'fulfilment': _$OccasionFulfilmentEnumMap[instance.fulfilment]!,
  'address': instance.address?.toJson(),
  'city': instance.city?.toJson(),
  'pickupPoint': instance.pickupPoint?.toJson(),
  'locationNote': instance.locationNote,
  'notes': instance.notes,
  'lines': instance.lines.map((e) => e.toJson()).toList(),
  'breakdown': instance.breakdown.map((e) => e.toJson()).toList(),
  'estimateHalalas': instance.estimateHalalas,
  'quotedHalalas': instance.quotedHalalas,
  'totalHalalas': instance.totalHalalas,
  'vatHalalas': instance.vatHalalas,
  'reviewReason': _$OccasionReviewReasonEnumMap[instance.reviewReason],
  'changeRequestNote': instance.changeRequestNote,
  'quote': instance.quote?.toJson(),
  'quoteExpiresAt': instance.quoteExpiresAt?.toIso8601String(),
  'depositPct': instance.depositPct,
  'depositHalalas': instance.depositHalalas,
  'balanceHalalas': instance.balanceHalalas,
  'linkedAnimal': ?instance.linkedAnimal?.toJson(),
  'prepaidHalalas': ?instance.prepaidHalalas,
  'depositDueHalalas': ?instance.depositDueHalalas,
  'balanceDueHalalas': ?instance.balanceDueHalalas,
  'balanceOpensAt': instance.balanceOpensAt?.toIso8601String(),
  'balanceDueAt': instance.balanceDueAt?.toIso8601String(),
  'balanceMethod': _$OccasionBalanceMethodEnumMap[instance.balanceMethod],
  'payments': instance.payments.map((e) => e.toJson()).toList(),
  'paidHalalas': instance.paidHalalas,
  'balanceStatus': _$OccasionPaymentPartStatusEnumMap[instance.balanceStatus],
  'paymentMethods': instance.paymentMethods
      .map((e) => _$OccasionPaymentMethodEnumMap[e]!)
      .toList(),
  'refunds': instance.refunds.map((e) => e.toJson()).toList(),
  'refundOnCancelHalalas': instance.refundOnCancelHalalas,
  'allowedActions': instance.allowedActions
      .map((e) => _$OccasionCustomerActionEnumMap[e]!)
      .toList(),
  'orderId': instance.orderId,
  'orderNumber': instance.orderNumber,
  'cancelledBy': _$OccasionActorTypeEnumMap[instance.cancelledBy],
  'cancelReason': instance.cancelReason,
  'timeline': instance.timeline.map((e) => e.toJson()).toList(),
  'createdAt': instance.createdAt.toIso8601String(),
  'updatedAt': instance.updatedAt.toIso8601String(),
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

const _$OccasionFulfilmentEnumMap = {
  OccasionFulfilment.delivery: 'delivery',
  OccasionFulfilment.pickup: 'pickup',
  OccasionFulfilment.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionReviewReasonEnumMap = {
  OccasionReviewReason.carcasses: 'carcasses',
  OccasionReviewReason.amount: 'amount',
  OccasionReviewReason.notes: 'notes',
  OccasionReviewReason.changeRequest: 'change_request',
  OccasionReviewReason.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionBalanceMethodEnumMap = {
  OccasionBalanceMethod.online: 'online',
  OccasionBalanceMethod.cod: 'cod',
  OccasionBalanceMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionPaymentPartStatusEnumMap = {
  OccasionPaymentPartStatus.locked: 'locked',
  OccasionPaymentPartStatus.due: 'due',
  OccasionPaymentPartStatus.pending: 'pending',
  OccasionPaymentPartStatus.paid: 'paid',
  OccasionPaymentPartStatus.cod: 'cod',
  OccasionPaymentPartStatus.void_: 'void',
  OccasionPaymentPartStatus.refunded: 'refunded',
  OccasionPaymentPartStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionPaymentMethodEnumMap = {
  OccasionPaymentMethod.mada: 'mada',
  OccasionPaymentMethod.card: 'card',
  OccasionPaymentMethod.cod: 'cod',
  OccasionPaymentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionCustomerActionEnumMap = {
  OccasionCustomerAction.accept: 'accept',
  OccasionCustomerAction.requestChange: 'request_change',
  OccasionCustomerAction.payDeposit: 'pay_deposit',
  OccasionCustomerAction.payFull: 'pay_full',
  OccasionCustomerAction.payBalance: 'pay_balance',
  OccasionCustomerAction.chooseCodBalance: 'choose_cod_balance',
  OccasionCustomerAction.cancel: 'cancel',
  OccasionCustomerAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionActorTypeEnumMap = {
  OccasionActorType.customer: 'customer',
  OccasionActorType.admin: 'admin',
  OccasionActorType.system: 'system',
  OccasionActorType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
