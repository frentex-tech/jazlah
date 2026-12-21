import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart' show DateFormat, NumberFormat;
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/loyalty/domain/points.dart';
import 'package:jazlah/features/loyalty/presentation/loyalty_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Riyadh time (UTC+3, no daylight saving), like every date the app shows.
DateTime _riyadh(DateTime utc) => utc.toUtc().add(const Duration(hours: 3));

String _count(int n) => NumberFormat.decimalPattern('en').format(n);

Widget _page(BuildContext context, String title, Widget body) {
  final l10n = AppLocalizations.of(context);
  return Scaffold(
    body: SafeArea(
      child: Column(
        children: [
          JAppHeader.page(title: title, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
          Expanded(child: body),
        ],
      ),
    ),
  );
}

Widget _error(AppLocalizations l10n, Object error, VoidCallback retry) =>
    CatalogErrorPanel(error: error, title: l10n.pointsError, body: l10n.ordersErrorBody, onRetry: retry);

/// «للمستوى الذهبي» / «to Gold»: the Arabic preposition joins the article (ل + ال → لل).
String _toTier(AppLocalizations l10n, String tier) => l10n.localeName != 'ar'
    ? 'to $tier'
    : tier.startsWith('ال')
    ? 'ل${tier.substring(1)}'
    : 'لـ$tier';

String tierLabel(AppLocalizations l10n, String code) => switch (code) {
  'bronze' => l10n.pointsTierBronze,
  'silver' => l10n.pointsTierSilver,
  'gold' => l10n.pointsTierGold,
  'platinum' => l10n.pointsTierPlatinum,
  _ => code,
};

/// «نقاطي» (LOY-MOB-1 #174, Figma 352-33278; loading 352-39484, error 352-39672): the balance and how points are
/// earned. The rewards catalog (352-33396) waits for its contract and stays hidden.
class PointsScreen extends ConsumerWidget {
  const PointsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final points = ref.watch(pointsProvider);
    final Widget body;
    if (points.hasError && !points.hasValue) {
      body = Center(child: _error(l10n, points.error!, () => ref.invalidate(pointsProvider)));
    } else if (points.value case final p?) {
      body = RefreshIndicator(
        onRefresh: () => ref.refresh(pointsProvider.future),
        child: ListView(
          padding: const EdgeInsets.all(JSpace.s16),
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            _BalanceCard(points: p),
            const SizedBox(height: JSpace.s16),
            JButton(
              label: l10n.pointsHistory,
              variant: JButtonVariant.secondary,
              expand: true,
              onPressed: () => context.push(Routes.pointsHistory),
            ),
            const SizedBox(height: JSpace.s24),
            Text(l10n.pointsHowTitle, style: JText.h3),
            const SizedBox(height: JSpace.s12),
            _HowToEarn(points: p),
          ],
        ),
      );
    } else {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: const [
          JSkeletonRow(),
          SizedBox(height: JSpace.s12),
          JSkeletonRow(),
          SizedBox(height: JSpace.s12),
          JSkeletonRow(),
        ],
      );
    }
    return _page(context, l10n.pointsTitle, body);
  }
}

class _BalanceCard extends StatelessWidget {
  const _BalanceCard({required this.points});

  final PointsSummary points;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final p = points;
    final tier = p.tier;
    return Container(
      padding: const EdgeInsets.all(JSpace.s20),
      decoration: BoxDecoration(color: JColors.brand, borderRadius: BorderRadius.circular(JRadius.md)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(l10n.pointsBalance, style: JText.bodyM.copyWith(color: JColors.sand)),
              ),
              if (tier != null) JBadge(label: tierLabel(l10n, tier.current), icon: JIcons.starFill),
            ],
          ),
          const SizedBox(height: JSpace.s8),
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(_count(p.balance), style: JText.displayL.copyWith(color: JColors.goldLight)),
              const SizedBox(width: JSpace.s8),
              Text(l10n.pointsUnit, style: JText.h3.copyWith(color: JColors.paper)),
            ],
          ),
          if (tier?.progress case final progress? when tier!.next != null) ...[
            const SizedBox(height: JSpace.s12),
            _TierBar(filled: progress),
          ],
          const SizedBox(height: JSpace.s12),
          Text(
            [
              if (tier?.next case final next? when tier!.pointsToNext > 0)
                l10n.pointsTierNext(tier.pointsToNext, _toTier(l10n, tierLabel(l10n, next))),
              l10n.pointsWorth(l10n.productPrice(formatHalalas(p.valueHalalas))),
            ].join(' · '),
            style: JText.caption.copyWith(color: JColors.paper),
          ),
          if (p.expiringPoints > 0 && p.expiringAt != null) ...[
            const SizedBox(height: JSpace.s4),
            Text(
              l10n.pointsExpiring(p.expiringPoints, DateFormat('d MMMM', lang).format(_riyadh(p.expiringAt!))),
              style: JText.caption.copyWith(color: JColors.goldLight),
            ),
          ],
        ],
      ),
    );
  }
}

/// Seven segments, the share of the way to the next level (12-month points over its threshold) in gold.
class _TierBar extends StatelessWidget {
  const _TierBar({required this.filled});

  final double filled;

  @override
  Widget build(BuildContext context) {
    const segments = 7;
    final gold = (filled * segments).round();
    return ExcludeSemantics(
      // The line under it says the same in words.
      child: Row(
        children: [
          for (var i = 0; i < segments; i++) ...[
            if (i > 0) const SizedBox(width: 6),
            Expanded(
              child: Container(
                height: 6,
                decoration: BoxDecoration(
                  // In RTL the bar fills from the start, the right.
                  color: i < gold ? JColors.gold : JColors.paper,
                  borderRadius: BorderRadius.circular(JRadius.pill),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _HowToEarn extends StatelessWidget {
  const _HowToEarn({required this.points});

  final PointsSummary points;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final p = points;
    final rows = <(IconData, String, String, String)>[
      if (p.pointsPerRiyal > 0)
        (JIcons.shoppingBag, l10n.pointsPerRiyal, l10n.pointsPerRiyalBody, l10n.pointsPlusUnit(p.pointsPerRiyal)),
      // Only the actions the app knows and the admin left on.
      for (final MapEntry(key: action, value: n) in p.bonuses.entries)
        if (n > 0)
          if (switch (action) {
                'story_published' => (JIcons.camera, l10n.pointsStory, l10n.pointsStoryBody),
                'rating' => (JIcons.starFill, l10n.pointsRating, l10n.pointsRatingBody),
                'referral' => (JIcons.userPlus, l10n.pointsReferral, l10n.pointsReferralBody),
                'charity_contribution' => (JIcons.pawPrint, l10n.pointsCharity, l10n.pointsCharityBody),
                _ => null,
              }
              case (final icon, final title, final body))
            (icon, title, body, '+${_count(n)}'),
    ];
    return CartCard(
      gap: 0,
      padding: 0,
      children: [
        for (final (i, (icon, title, body, value)) in rows.indexed) ...[
          if (i > 0) const Divider(height: 1, color: JColors.line),
          Padding(
            padding: const EdgeInsets.all(JSpace.s16),
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: const BoxDecoration(color: JColors.sand, shape: BoxShape.circle),
                  child: Icon(icon, size: 20, color: JColors.brand),
                ),
                const SizedBox(width: JSpace.s12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: JText.labelM),
                      Text(body, style: JText.caption.copyWith(color: JColors.ink2)),
                    ],
                  ),
                ),
                Text(
                  value,
                  style: JText.labelM.copyWith(color: JColors.goldText),
                  textDirection: TextDirection.ltr,
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

enum _Filter { all, earned, redeemed }

/// «سجل النقاط» (Figma 352-33580; loading 352-38927, empty 352-39046, error 352-39143): every movement by month.
class PointsHistoryScreen extends ConsumerStatefulWidget {
  const PointsHistoryScreen({super.key});

  @override
  ConsumerState<PointsHistoryScreen> createState() => _PointsHistoryScreenState();
}

class _PointsHistoryScreenState extends ConsumerState<PointsHistoryScreen> {
  final List<String?> _cursors = [null];
  _Filter _filter = _Filter.all;

  bool _shown(PointsMove m) => switch (_filter) {
    _Filter.all => true,
    _Filter.earned => m.points > 0,
    _Filter.redeemed => m.type == 'redeem',
  };

  Future<void> _refresh() async {
    for (final c in _cursors) {
      ref.invalidate(pointsPageProvider(c));
    }
    setState(() => _cursors.removeRange(1, _cursors.length));
    try {
      await ref.read(pointsPageProvider(null).future);
    } on Object {
      // The error state renders from the provider.
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final pages = [for (final c in _cursors) ref.watch(pointsPageProvider(c))];
    final first = pages.first;
    final moves = [
      for (final p in pages)
        if (p.value case final v?) ...v.items.where(_shown),
    ];
    // Grouped by Riyadh month, newest first as the API sends them.
    final months = <DateTime, List<PointsMove>>{};
    for (final m in moves) {
      final d = _riyadh(m.createdAt);
      months.putIfAbsent(DateTime(d.year, d.month), () => []).add(m);
    }
    final Widget body;
    if (first.hasError && !first.hasValue) {
      body = Center(child: _error(l10n, first.error!, _refresh));
    } else if (!first.hasValue) {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: const [
          JSkeletonRow(),
          SizedBox(height: JSpace.s12),
          JSkeletonRow(),
          SizedBox(height: JSpace.s12),
          JSkeletonRow(),
        ],
      );
    } else if (first.value!.items.isEmpty) {
      body = Center(
        child: JEmptyState(
          kind: JEmptyStateKind.orders,
          title: l10n.pointsHistoryEmpty,
          body: l10n.pointsHistoryEmptyBody,
        ),
      );
    } else {
      body = RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          padding: const EdgeInsets.all(JSpace.s16),
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            Wrap(
              spacing: JSpace.s8,
              children: [
                for (final f in _Filter.values)
                  JChip(
                    label: switch (f) {
                      _Filter.all => l10n.pointsFilterAll,
                      _Filter.earned => l10n.pointsFilterEarned,
                      _Filter.redeemed => l10n.pointsFilterRedeemed,
                    },
                    selected: _filter == f,
                    onTap: () => setState(() => _filter = f),
                  ),
              ],
            ),
            const SizedBox(height: JSpace.s16),
            if (moves.isEmpty)
              JEmptyState(
                kind: JEmptyStateKind.search,
                title: l10n.pointsFilterEmpty,
                body: l10n.pointsHistoryEmptyBody,
              ),
            for (final MapEntry(key: month, value: items) in months.entries) ...[
              Text(DateFormat('MMMM y', lang).format(month), style: JText.labelM.copyWith(color: JColors.ink2)),
              const SizedBox(height: JSpace.s8),
              CartCard(
                gap: 0,
                padding: 0,
                children: [
                  for (final (i, m) in items.indexed) ...[
                    if (i > 0) const Divider(height: 1, color: JColors.line),
                    _MoveRow(m),
                  ],
                ],
              ),
              const SizedBox(height: JSpace.s16),
            ],
            for (final (p, page) in pages.indexed.skip(1))
              if (page.isLoading && !page.hasValue)
                const JSkeletonRow()
              else if (page.hasError)
                _error(l10n, page.error!, () => ref.invalidate(pointsPageProvider(_cursors[p]))),
            if (pages.last.value?.nextCursor case final cursor?)
              JButton(
                label: l10n.pointsMore,
                variant: JButtonVariant.secondary,
                expand: true,
                onPressed: () => setState(() => _cursors.add(cursor)),
              ),
          ],
        ),
      );
    }
    return _page(context, l10n.pointsHistory, body);
  }
}

class _MoveRow extends StatelessWidget {
  const _MoveRow(this.m);

  final PointsMove m;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final added = m.points > 0;
    final title = switch (m.type) {
      'earn' when m.orderNumber != null => l10n.pointsTxOrder(m.orderNumber!),
      'earn' => l10n.pointsTxEarn,
      'bonus' => l10n.pointsTxBonus,
      'redeem' => l10n.pointsTxRedeem,
      'expire' => l10n.pointsTxExpire,
      'reversal' => l10n.pointsTxReversal,
      'admin_credit' => l10n.pointsTxAdminCredit,
      'admin_debit' => l10n.pointsTxAdminDebit,
      _ => l10n.pointsTxOther,
    };
    final sub = [
      DateFormat('d MMMM', lang).format(_riyadh(m.createdAt)),
      if (m.orderAmountHalalas case final a?) l10n.productPrice(formatHalalas(a)),
      if (m.note case final n? when n.isNotEmpty) n,
    ].join(' · ');
    final row = Padding(
      padding: const EdgeInsets.all(JSpace.s16),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(color: added ? JColors.successBg : JColors.dangerBg, shape: BoxShape.circle),
            child: Icon(
              added ? JIcons.arrowUp : JIcons.arrowDown,
              size: 18,
              color: added ? JColors.success : JColors.danger,
            ),
          ),
          const SizedBox(width: JSpace.s12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: JText.labelM),
                Text(sub, style: JText.caption.copyWith(color: JColors.ink2)),
              ],
            ),
          ),
          Text(
            '${added ? '+' : '−'}${_count(m.points.abs())}',
            style: JText.labelM.copyWith(color: added ? JColors.success : JColors.danger),
            textDirection: TextDirection.ltr,
          ),
        ],
      ),
    );
    final orderId = m.orderId;
    if (orderId == null) return row;
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => context.push(Routes.order(Uri.encodeComponent(orderId))),
        child: row,
      ),
    );
  }
}
