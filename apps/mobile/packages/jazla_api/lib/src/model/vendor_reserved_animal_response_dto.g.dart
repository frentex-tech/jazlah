// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_reserved_animal_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorReservedAnimalResponseDto _$VendorReservedAnimalResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorReservedAnimalResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'status',
      'bookingId',
      'customer',
      'vendor',
      'product',
      'size',
      'tagNumber',
      'weightKg',
      'ageMonths',
      'photo',
      'agreedPriceHalalas',
      'depositHalalas',
      'visitFeeCreditHalalas',
      'remainingBeforeFeesHalalas',
      'depositDueAt',
      'depositPayment',
      'depositPaidWith',
      'refundStatus',
      'order',
      'occasionRequestId',
      'cancelReason',
      'cancelNote',
      'vendorAllowedActions',
      'registeredAt',
      'depositPaidAt',
      'scheduledAt',
      'slaughteredAt',
      'cancelledAt',
      'updatedAt',
    ],
  );
  final val = VendorReservedAnimalResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$ReservedAnimalStatusEnumMap,
        v,
        unknownValue: ReservedAnimalStatus.unknownDefaultOpenApi,
      ),
    ),
    bookingId: $checkedConvert('bookingId', (v) => v as String),
    customer: $checkedConvert(
      'customer',
      (v) =>
          ReservedAnimalCustomerResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    vendor: $checkedConvert(
      'vendor',
      (v) =>
          ReservedAnimalVendorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    product: $checkedConvert(
      'product',
      (v) =>
          ReservedAnimalProductResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    size: $checkedConvert(
      'size',
      (v) => ReservedAnimalSizeResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    tagNumber: $checkedConvert('tagNumber', (v) => v as String),
    weightKg: $checkedConvert('weightKg', (v) => v as num?),
    ageMonths: $checkedConvert('ageMonths', (v) => (v as num?)?.toInt()),
    photo: $checkedConvert(
      'photo',
      (v) => v == null
          ? null
          : ReservedAnimalPhotoResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    agreedPriceHalalas: $checkedConvert(
      'agreedPriceHalalas',
      (v) => (v as num).toInt(),
    ),
    depositHalalas: $checkedConvert(
      'depositHalalas',
      (v) => (v as num).toInt(),
    ),
    visitFeeCreditHalalas: $checkedConvert(
      'visitFeeCreditHalalas',
      (v) => (v as num).toInt(),
    ),
    remainingBeforeFeesHalalas: $checkedConvert(
      'remainingBeforeFeesHalalas',
      (v) => (v as num).toInt(),
    ),
    depositDueAt: $checkedConvert(
      'depositDueAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    depositPayment: $checkedConvert(
      'depositPayment',
      (v) => v == null
          ? null
          : VendorAnimalDepositPaymentResponseDto.fromJson(
              v as Map<String, dynamic>,
            ),
    ),
    depositPaidWith: $checkedConvert(
      'depositPaidWith',
      (v) => $enumDecodeNullable(
        _$AnimalDepositMethodEnumMap,
        v,
        unknownValue: AnimalDepositMethod.unknownDefaultOpenApi,
      ),
    ),
    refundStatus: $checkedConvert(
      'refundStatus',
      (v) => $enumDecodeNullable(
        _$AnimalRefundStatusEnumMap,
        v,
        unknownValue: AnimalRefundStatus.unknownDefaultOpenApi,
      ),
    ),
    order: $checkedConvert(
      'order',
      (v) => v == null
          ? null
          : ReservedAnimalOrderResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    occasionRequestId: $checkedConvert(
      'occasionRequestId',
      (v) => v as String?,
    ),
    cancelReason: $checkedConvert(
      'cancelReason',
      (v) => $enumDecodeNullable(
        _$ReservedAnimalCancelReasonEnumMap,
        v,
        unknownValue: ReservedAnimalCancelReason.unknownDefaultOpenApi,
      ),
    ),
    cancelNote: $checkedConvert('cancelNote', (v) => v as String?),
    vendorAllowedActions: $checkedConvert(
      'vendorAllowedActions',
      (v) => (v as List<dynamic>)
          .map((e) => $enumDecode(_$ReservedAnimalVendorActionEnumMap, e))
          .toList(),
    ),
    registeredAt: $checkedConvert(
      'registeredAt',
      (v) => DateTime.parse(v as String),
    ),
    depositPaidAt: $checkedConvert(
      'depositPaidAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    scheduledAt: $checkedConvert(
      'scheduledAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    slaughteredAt: $checkedConvert(
      'slaughteredAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    cancelledAt: $checkedConvert(
      'cancelledAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$VendorReservedAnimalResponseDtoToJson(
  VendorReservedAnimalResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'status': _$ReservedAnimalStatusEnumMap[instance.status]!,
  'bookingId': instance.bookingId,
  'customer': instance.customer.toJson(),
  'vendor': instance.vendor.toJson(),
  'product': instance.product.toJson(),
  'size': instance.size.toJson(),
  'tagNumber': instance.tagNumber,
  'weightKg': instance.weightKg,
  'ageMonths': instance.ageMonths,
  'photo': instance.photo?.toJson(),
  'agreedPriceHalalas': instance.agreedPriceHalalas,
  'depositHalalas': instance.depositHalalas,
  'visitFeeCreditHalalas': instance.visitFeeCreditHalalas,
  'remainingBeforeFeesHalalas': instance.remainingBeforeFeesHalalas,
  'depositDueAt': instance.depositDueAt?.toIso8601String(),
  'depositPayment': instance.depositPayment?.toJson(),
  'depositPaidWith': _$AnimalDepositMethodEnumMap[instance.depositPaidWith],
  'refundStatus': _$AnimalRefundStatusEnumMap[instance.refundStatus],
  'order': instance.order?.toJson(),
  'occasionRequestId': instance.occasionRequestId,
  'cancelReason': _$ReservedAnimalCancelReasonEnumMap[instance.cancelReason],
  'cancelNote': instance.cancelNote,
  'vendorAllowedActions': instance.vendorAllowedActions
      .map((e) => _$ReservedAnimalVendorActionEnumMap[e]!)
      .toList(),
  'registeredAt': instance.registeredAt.toIso8601String(),
  'depositPaidAt': instance.depositPaidAt?.toIso8601String(),
  'scheduledAt': instance.scheduledAt?.toIso8601String(),
  'slaughteredAt': instance.slaughteredAt?.toIso8601String(),
  'cancelledAt': instance.cancelledAt?.toIso8601String(),
  'updatedAt': instance.updatedAt.toIso8601String(),
};

const _$ReservedAnimalStatusEnumMap = {
  ReservedAnimalStatus.reserved: 'reserved',
  ReservedAnimalStatus.depositPaid: 'deposit_paid',
  ReservedAnimalStatus.scheduled: 'scheduled',
  ReservedAnimalStatus.linkedOccasion: 'linked_occasion',
  ReservedAnimalStatus.slaughtered: 'slaughtered',
  ReservedAnimalStatus.cancelled: 'cancelled',
  ReservedAnimalStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$AnimalDepositMethodEnumMap = {
  AnimalDepositMethod.mada: 'mada',
  AnimalDepositMethod.card: 'card',
  AnimalDepositMethod.wallet: 'wallet',
  AnimalDepositMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$AnimalRefundStatusEnumMap = {
  AnimalRefundStatus.pending: 'pending',
  AnimalRefundStatus.refunded: 'refunded',
  AnimalRefundStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$ReservedAnimalCancelReasonEnumMap = {
  ReservedAnimalCancelReason.depositExpired: 'deposit_expired',
  ReservedAnimalCancelReason.customerCancelled: 'customer_cancelled',
  ReservedAnimalCancelReason.vendorCancelled: 'vendor_cancelled',
  ReservedAnimalCancelReason.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$ReservedAnimalVendorActionEnumMap = {
  ReservedAnimalVendorAction.cancel: 'cancel',
  ReservedAnimalVendorAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};
