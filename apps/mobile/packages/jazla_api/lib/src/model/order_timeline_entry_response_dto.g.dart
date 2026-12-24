// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_timeline_entry_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderTimelineEntryResponseDto _$OrderTimelineEntryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OrderTimelineEntryResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'at',
      'kind',
      'labelAr',
      'labelEn',
      'amountHalalas',
      'actorName',
    ],
  );
  final val = OrderTimelineEntryResponseDto(
    at: $checkedConvert('at', (v) => DateTime.parse(v as String)),
    kind: $checkedConvert(
      'kind',
      (v) => $enumDecode(
        _$OrderTimelineKindEnumMap,
        v,
        unknownValue: OrderTimelineKind.unknownDefaultOpenApi,
      ),
    ),
    labelAr: $checkedConvert('labelAr', (v) => v as String),
    labelEn: $checkedConvert('labelEn', (v) => v as String),
    amountHalalas: $checkedConvert(
      'amountHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    actorName: $checkedConvert('actorName', (v) => v as String?),
    occasionPart: $checkedConvert(
      'occasionPart',
      (v) => $enumDecodeNullable(
        _$PaymentOccasionPartEnumMap,
        v,
        unknownValue: PaymentOccasionPart.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$OrderTimelineEntryResponseDtoToJson(
  OrderTimelineEntryResponseDto instance,
) => <String, dynamic>{
  'at': instance.at.toIso8601String(),
  'kind': _$OrderTimelineKindEnumMap[instance.kind]!,
  'labelAr': instance.labelAr,
  'labelEn': instance.labelEn,
  'amountHalalas': instance.amountHalalas,
  'actorName': instance.actorName,
  'occasionPart': ?_$PaymentOccasionPartEnumMap[instance.occasionPart],
};

const _$OrderTimelineKindEnumMap = {
  OrderTimelineKind.statusChanged: 'status_changed',
  OrderTimelineKind.paymentCaptured: 'payment_captured',
  OrderTimelineKind.paymentFailed: 'payment_failed',
  OrderTimelineKind.walletPaid: 'wallet_paid',
  OrderTimelineKind.walletRestored: 'wallet_restored',
  OrderTimelineKind.refundCreated: 'refund_created',
  OrderTimelineKind.courierAssigned: 'courier_assigned',
  OrderTimelineKind.deliveryRescheduled: 'delivery_rescheduled',
  OrderTimelineKind.complaintOpened: 'complaint_opened',
  OrderTimelineKind.complaintResolved: 'complaint_resolved',
  OrderTimelineKind.complaintRejected: 'complaint_rejected',
  OrderTimelineKind.cookingAssigned: 'cooking_assigned',
  OrderTimelineKind.cookingMeatSent: 'cooking_meat_sent',
  OrderTimelineKind.cookingReceived: 'cooking_received',
  OrderTimelineKind.cookingStarted: 'cooking_started',
  OrderTimelineKind.cookingReady: 'cooking_ready',
  OrderTimelineKind.cookingRescheduled: 'cooking_rescheduled',
  OrderTimelineKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PaymentOccasionPartEnumMap = {
  PaymentOccasionPart.deposit: 'deposit',
  PaymentOccasionPart.balance: 'balance',
  PaymentOccasionPart.full: 'full',
  PaymentOccasionPart.unknownDefaultOpenApi: 'unknown_default_open_api',
};
