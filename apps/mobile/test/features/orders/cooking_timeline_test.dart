import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jazla_api/jazla_api.dart' show OrderResponseDto;
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/checkout/data/api_order_repository.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';
import 'package:jazlah/features/orders/presentation/order_widgets.dart';
import 'package:jazlah/l10n/app_localizations_ar.dart';

import '../../helpers/fake_api.dart';

final _at = DateTime.utc(2026, 12, 24, 6);

/// A delivery order at [status] with a cooking job at [stage]; stages up to [stage] carry a time.
OrderDetail _cooked(String status, CookingStage stage, {List<String> history = const []}) {
  const order = [CookingStage.preparing, CookingStage.atKitchen, CookingStage.cooking, CookingStage.ready];
  return OrderDetail(
    order: orderFrom(OrderResponseDto.fromJson(orderJson('o1', status: status))),
    history: [
      for (final (i, to) in ['new', 'confirmed', ...history].indexed)
        OrderStatusChange(to, _at.add(Duration(minutes: i))),
    ],
    cookingJob: CookingJob(
      stage: stage,
      stages: [
        for (final s in [...order, CookingStage.onTheWay])
          // `preparing` stays null while the job is unassigned (contract §5.6).
          CookingStep(s, s.index <= stage.index && stage != CookingStage.preparing ? _at : null),
      ],
    ),
  );
}

void main() {
  setUpAll(initializeDateFormatting);
  final l10n = AppLocalizationsAr();
  const cooking = [
    'تم استلام الطلب',
    'مؤكد',
    'يتجهّز اللحم في جزلة',
    'في المطبخ',
    'يُطبخ الآن',
    'جاهز',
    'في الطريق إليك',
  ];

  List<String> titles((List<JTimelineStep>, int) t) => [for (final s in t.$1) s.title];

  test('preparing with no time yet: the five stages, preparing current, no time on it', () {
    final t = orderTimeline(l10n, _cooked('confirmed', CookingStage.preparing))!;
    expect(titles(t), [...cooking, 'تم التسليم']);
    expect(t.$2, 3);
    expect(t.$1[2].time, isNull);
  });

  test('cooking: the order steps after confirmed fold into the stages, times in Riyadh', () {
    final t = orderTimeline(l10n, _cooked('preparing', CookingStage.cooking, history: ['preparing']))!;
    expect(titles(t), [...cooking, 'تم التسليم']);
    expect(t.$2, 5);
    expect(t.$1[4].time, orderTimestamp(l10n, _at));
    expect(t.$1[4].time, isNot(contains('T')));
    expect(t.$1[5].time, isNull);
  });

  test('on the way: out_for_delivery is «في الطريق إليك», shown once', () {
    final d = _cooked('out_for_delivery', CookingStage.onTheWay, history: ['preparing', 'ready', 'out_for_delivery']);
    final t = orderTimeline(l10n, d)!;
    expect(titles(t), [...cooking, 'تم التسليم']);
    expect(t.$2, 7);
    expect(titles(t).where((s) => s == 'في الطريق إليك'), hasLength(1));
  });

  test('delivered: every step, the last one current with its time', () {
    final d = _cooked('delivered', CookingStage.onTheWay, history: ['preparing', 'out_for_delivery', 'delivered']);
    final t = orderTimeline(l10n, d)!;
    expect(titles(t), [...cooking, 'تم التسليم']);
    expect(t.$2, t.$1.length);
    expect(t.$1.last.time, isNotNull);
  });

  test('a cancelled cooking order (or job) shows the cancelled path', () {
    for (final d in [
      _cooked('cancelled', CookingStage.cancelled, history: ['cancelled']),
      _cooked('cancelled', CookingStage.cooking, history: ['cancelled']),
    ]) {
      final t = orderTimeline(l10n, d)!;
      expect(titles(t), ['تم استلام الطلب', 'مؤكد', 'ملغي']);
      expect(t.$2, 3);
    }
  });
}
