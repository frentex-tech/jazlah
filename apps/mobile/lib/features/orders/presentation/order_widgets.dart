import 'package:flutter/widgets.dart';
import 'package:intl/intl.dart' show DateFormat;

import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The badge of an ORD-API-2 status (Figma: «في الطريق» info, «تم التسليم» success, «ملغي» danger,
/// «قيد التجهيز» warning).
JBadge orderStatusBadge(AppLocalizations l10n, String status) {
  final (String label, JBadgeType type) = switch (status) {
    OrderStatus.pendingPayment => (l10n.statusPendingPayment, JBadgeType.warning),
    OrderStatus.created => (l10n.statusNew, JBadgeType.neutral),
    OrderStatus.confirmed => (l10n.statusConfirmed, JBadgeType.info),
    OrderStatus.preparing => (l10n.statusPreparing, JBadgeType.warning),
    OrderStatus.ready => (l10n.statusReady, JBadgeType.info),
    OrderStatus.pickedUp || OrderStatus.outForDelivery => (l10n.statusOnTheWay, JBadgeType.info),
    OrderStatus.delivered => (l10n.statusDelivered, JBadgeType.success),
    OrderStatus.collected => (l10n.statusCollected, JBadgeType.success),
    OrderStatus.cancelled => (l10n.statusCancelled, JBadgeType.danger),
    OrderStatus.deliveryFailed => (l10n.statusDeliveryFailed, JBadgeType.danger),
    OrderStatus.returned => (l10n.statusReturned, JBadgeType.danger),
    _ => (status, JBadgeType.neutral),
  };
  return JBadge(label: label, type: type, size: JBadgeSize.s);
}

/// «4:00 م» from a Riyadh `HH:mm`, shown as is.
String clock12(AppLocalizations l10n, String hhmm) {
  final [h, m] = hhmm.split(':');
  final hour = int.parse(h) % 12 == 0 ? 12 : int.parse(h) % 12;
  return '$hour:$m ${int.parse(h) >= 12 ? l10n.clockPmShort : l10n.clockAmShort}';
}

/// Today's Riyadh `yyyy-MM-dd` for [now] (UTC+3, no daylight saving).
String riyadhToday(DateTime now) {
  final r = now.toUtc().add(const Duration(hours: 3));
  return '${r.year}-${r.month.toString().padLeft(2, '0')}-${r.day.toString().padLeft(2, '0')}';
}

/// «اليوم، 4:00 م» on the day itself, else «7 نوفمبر 2026» (the card footer).
String orderWhen(BuildContext context, Order o, DateTime now) {
  final l10n = AppLocalizations.of(context);
  if (o.deliveryDate == riyadhToday(now)) {
    return o.window == null ? l10n.ordersToday : l10n.ordersTodayAt(clock12(l10n, o.window!.start));
  }
  final d = calendarDate(o.deliveryDate);
  return '${d.day} ${DateFormat('MMMM', context.lang).format(d)} ${d.year}';
}

/// «ريب آي بقري طازج × 2، ساق خروف × 1».
/// «ريب آي × 2، كبدة × 1» from the lines; a list row has only names, so «ريب آي، كبدة و3 أخرى» (empty: none).
String orderItemsText(BuildContext context, Order o) {
  final separator = context.lang == 'en' ? ', ' : '، ';
  if (o.items.isNotEmpty) {
    return [for (final i in o.items) '${i.name.of(context.lang)} × ${i.quantity}'].join(separator);
  }
  final names = [for (final n in o.itemNames) n.of(context.lang)].join(separator);
  final more = (o.itemCount ?? 0) - o.itemNames.length;
  // In words, not «+2»: a bare plus flips to «2+» inside an Arabic line.
  return more > 0 && names.isNotEmpty ? AppLocalizations.of(context).ordersItemsMore(names, more) : names;
}

/// Actual transitions retain their timestamps, including exceptions and repeated
/// delivery attempts. Upcoming steps are shown only for the active happy path.
(List<JTimelineStep>, int)? orderTimeline(AppLocalizations l10n, OrderDetail d) {
  final delivery = d.order.fulfilment == Fulfilment.delivery;
  String label(String status) => switch (status) {
    OrderStatus.pendingPayment => l10n.statusPendingPayment,
    OrderStatus.created => l10n.stepReceived,
    OrderStatus.confirmed => l10n.statusConfirmed,
    OrderStatus.preparing => l10n.stepPreparing,
    OrderStatus.ready => delivery ? l10n.stepReadyDelivery : l10n.stepReadyPickup,
    OrderStatus.pickedUp => l10n.trackingPickedUp,
    OrderStatus.outForDelivery => l10n.stepOnTheWay,
    OrderStatus.delivered => l10n.stepDelivered,
    OrderStatus.collected => l10n.stepCollected,
    OrderStatus.deliveryFailed => l10n.statusDeliveryFailed,
    OrderStatus.returned => l10n.statusReturned,
    OrderStatus.cancelled => l10n.statusCancelled,
    _ => status,
  };
  final history = [...d.history]..sort((a, b) => a.at.compareTo(b.at));
  final job = d.cookingJob;
  const exceptions = {OrderStatus.cancelled, OrderStatus.deliveryFailed, OrderStatus.returned};
  if (job != null && job.stage != CookingStage.cancelled && !exceptions.contains(d.order.status)) {
    // Cooking orders are delivery only: the kitchen's five stages stand for preparing..out_for_delivery.
    const before = {OrderStatus.pendingPayment, OrderStatus.created, OrderStatus.confirmed};
    final steps = [
      for (final h in history)
        if (before.contains(h.to)) JTimelineStep(title: label(h.to), time: orderTimestamp(l10n, h.at)),
    ];
    if (before.contains(d.order.status) && (history.isEmpty || history.last.to != d.order.status)) {
      steps.add(JTimelineStep(title: label(d.order.status)));
    }
    final current = steps.length + job.stage.index + 1;
    for (final stage in CookingStage.values.take(5)) {
      final at = job.stages.where((s) => s.stage == stage).firstOrNull?.at;
      steps.add(
        JTimelineStep(title: cookingStageLabel(l10n, stage), time: at == null ? null : orderTimestamp(l10n, at)),
      );
    }
    final delivered = history.where((h) => h.to == OrderStatus.delivered).lastOrNull;
    steps.add(
      JTimelineStep(
        title: label(OrderStatus.delivered),
        time: delivered == null ? null : orderTimestamp(l10n, delivered.at),
      ),
    );
    return (steps, d.order.status == OrderStatus.delivered ? steps.length : current);
  }
  final steps = [
    for (final h in history) JTimelineStep(title: label(h.to), time: orderTimestamp(l10n, h.at)),
  ];
  if (history.isEmpty || history.last.to != d.order.status) {
    steps.add(JTimelineStep(title: label(d.order.status)));
  }
  final current = steps.length;
  final path = [
    OrderStatus.pendingPayment,
    OrderStatus.created,
    OrderStatus.confirmed,
    OrderStatus.preparing,
    OrderStatus.ready,
    if (delivery) ...[
      OrderStatus.pickedUp,
      OrderStatus.outForDelivery,
      OrderStatus.delivered,
    ] else
      OrderStatus.collected,
  ];
  final index = path.indexOf(d.order.status);
  if (index >= 0) {
    for (final status in path.skip(index + 1)) {
      steps.add(JTimelineStep(title: label(status)));
    }
  }
  return (steps, current);
}

String cookingStageLabel(AppLocalizations l10n, CookingStage stage) => switch (stage) {
  CookingStage.preparing => l10n.cookStagePreparing,
  CookingStage.atKitchen => l10n.cookStageAtKitchen,
  CookingStage.cooking => l10n.cookStageCooking,
  CookingStage.ready => l10n.cookStageReady,
  CookingStage.onTheWay => l10n.cookStageOnTheWay,
  CookingStage.cancelled => l10n.statusCancelled,
};

/// Display conversion only; business time decisions stay on the server.
String orderTimestamp(AppLocalizations l10n, DateTime at) {
  final r = at.toUtc().add(const Duration(hours: 3));
  final hhmm = '${r.hour.toString().padLeft(2, '0')}:${r.minute.toString().padLeft(2, '0')}';
  return '${DateFormat('yMMMd', l10n.localeName).format(r)} · ${clock12(l10n, hhmm)}';
}
