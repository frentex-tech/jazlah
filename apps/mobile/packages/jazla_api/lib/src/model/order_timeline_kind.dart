//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
enum OrderTimelineKind {
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'status_changed')
      statusChanged(r'status_changed'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'payment_captured')
      paymentCaptured(r'payment_captured'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'payment_failed')
      paymentFailed(r'payment_failed'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'wallet_paid')
      walletPaid(r'wallet_paid'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'wallet_restored')
      walletRestored(r'wallet_restored'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'refund_created')
      refundCreated(r'refund_created'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'courier_assigned')
      courierAssigned(r'courier_assigned'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'delivery_rescheduled')
      deliveryRescheduled(r'delivery_rescheduled'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'complaint_opened')
      complaintOpened(r'complaint_opened'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'complaint_resolved')
      complaintResolved(r'complaint_resolved'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'complaint_rejected')
      complaintRejected(r'complaint_rejected'),
          /// What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OrderTimelineKind(this.value);

  final String value;

  @override
  String toString() => value;
}
