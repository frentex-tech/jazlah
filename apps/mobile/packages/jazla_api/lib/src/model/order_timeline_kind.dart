//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
enum OrderTimelineKind {
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'status_changed')
      statusChanged(r'status_changed'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'payment_captured')
      paymentCaptured(r'payment_captured'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'payment_failed')
      paymentFailed(r'payment_failed'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'wallet_paid')
      walletPaid(r'wallet_paid'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'wallet_restored')
      walletRestored(r'wallet_restored'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'refund_created')
      refundCreated(r'refund_created'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'courier_assigned')
      courierAssigned(r'courier_assigned'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'delivery_rescheduled')
      deliveryRescheduled(r'delivery_rescheduled'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'complaint_opened')
      complaintOpened(r'complaint_opened'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'complaint_resolved')
      complaintResolved(r'complaint_resolved'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'complaint_rejected')
      complaintRejected(r'complaint_rejected'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'cooking_assigned')
      cookingAssigned(r'cooking_assigned'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'cooking_meat_sent')
      cookingMeatSent(r'cooking_meat_sent'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'cooking_received')
      cookingReceived(r'cooking_received'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'cooking_started')
      cookingStarted(r'cooking_started'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'cooking_ready')
      cookingReady(r'cooking_ready'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'cooking_rescheduled')
      cookingRescheduled(r'cooking_rescheduled'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OrderTimelineKind(this.value);

  final String value;

  @override
  String toString() => value;
}
