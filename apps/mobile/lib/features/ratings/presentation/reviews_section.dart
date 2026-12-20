import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/complaints/presentation/complaint_widgets.dart' show complaintWhen;
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/features/ratings/data/ratings_repository.dart';
import 'package:jazlah/features/ratings/presentation/rating_sheet.dart';
import 'package:jazlah/features/ratings/presentation/ratings_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «التقييمات» on the product page and in the store's reviews sheet: the average, the count and the reviews newest
/// first, more on demand. Nothing while the `ratings` flag is off, while loading, when the reviews fail to load, or
/// before the first one.
class ReviewsSection extends ConsumerStatefulWidget {
  const ReviewsSection({required this.of, required this.id, super.key, this.top = 0});

  final ReviewsOf of;
  final String id;

  /// The gap above, only when the section shows.
  final double top;

  @override
  ConsumerState<ReviewsSection> createState() => _ReviewsSectionState();
}

class _ReviewsSectionState extends ConsumerState<ReviewsSection> {
  /// The pages after the first, loaded with «عرض المزيد».
  final List<Review> _more = [];
  String? _cursor;
  bool _paged = false;
  bool _loading = false;

  Future<void> _loadMore() async {
    setState(() => _loading = true);
    try {
      final page = await ref.read(ratingsRepositoryProvider).reviews(widget.of, widget.id, cursor: _cursor);
      if (!mounted) return;
      setState(() {
        _more.addAll(page.items);
        _cursor = page.nextCursor;
        _paged = true;
      });
    } on Object {
      if (mounted) showJToast(context, message: AppLocalizations.of(context).loadMoreFailed, kind: JToastKind.error);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!ref.watch(featureOnProvider(Feature.ratings))) return const SizedBox.shrink();
    final key = (widget.of, widget.id);
    ref.listen(reviewsProvider(key), (_, next) {
      if (next.hasValue) {
        _more.clear();
        _paged = false;
      }
    });
    final first = ref.watch(reviewsProvider(key)).value;
    if (first == null || first.items.isEmpty) return const SizedBox.shrink();
    final l10n = AppLocalizations.of(context);
    final now = ref.watch(ordersClockProvider)();
    final items = [...first.items, ..._more];
    final next = _paged ? _cursor : first.nextCursor;
    final section = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Text(l10n.reviewsTitle, style: JText.h3),
            Expanded(child: _Average(first)),
          ],
        ),
        const SizedBox(height: JSpace.s12),
        for (final r in items) ...[
          JCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text(r.author, style: JText.labelM)),
                    StarsRow(r.stars),
                  ],
                ),
                const SizedBox(height: JSpace.s4),
                Text(complaintWhen(context, r.at, now), style: JText.caption.copyWith(color: JColors.muted)),
                if (r.comment != null) ...[
                  const SizedBox(height: JSpace.s8),
                  Text(r.comment!, style: JText.bodyM.copyWith(color: JColors.ink2)),
                ],
              ],
            ),
          ),
          const SizedBox(height: JSpace.s8),
        ],
        if (next != null)
          JButton(
            label: l10n.reviewsMore,
            variant: JButtonVariant.ghost,
            expand: true,
            loading: _loading,
            onPressed: _loading
                ? null
                : () {
                    _cursor = next;
                    unawaited(_loadMore());
                  },
          ),
      ],
    );
    return widget.top > 0
        ? Padding(
            padding: EdgeInsets.only(top: widget.top),
            child: section,
          )
        : section;
  }
}

/// The store page's line to its reviews: «التقييمات», the average and the count; opens them in a sheet. Hidden like
/// [ReviewsSection]; it brings its own top gap.
class ReviewsLink extends ConsumerWidget {
  const ReviewsLink({required this.of, required this.id, super.key});

  final ReviewsOf of;
  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (!ref.watch(featureOnProvider(Feature.ratings))) return const SizedBox.shrink();
    final r = ref.watch(reviewsProvider((of, id))).value;
    if (r == null || r.items.isEmpty) return const SizedBox.shrink();
    final l10n = AppLocalizations.of(context);
    return Padding(
      padding: const EdgeInsets.only(top: JSpace.s12),
      child: JCard(
        onTap: () => showJBottomSheet<void>(
          context,
          builder: (_) => Flexible(
            child: SingleChildScrollView(
              child: ReviewsSection(of: of, id: id),
            ),
          ),
        ),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 24),
          child: Row(
            children: [
              Text(l10n.reviewsTitle, style: JText.labelM),
              Expanded(child: _Average(r)),
              const SizedBox(width: JSpace.s8),
              Icon(
                Directionality.of(context) == TextDirection.rtl ? JIcons.caretLeft : JIcons.caretRight,
                size: 20,
                color: JColors.ink2,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// «★ 4.7 (3 تقييم)» at the end of the row; empty before an average.
class _Average extends StatelessWidget {
  const _Average(this.reviews);

  final Reviews reviews;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisAlignment: MainAxisAlignment.end,
    children: [
      if (reviews.average != null) ...[
        const SizedBox(width: JSpace.s8),
        const Icon(JIcons.starFill, size: 16, color: JColors.goldText),
        const SizedBox(width: JSpace.s8),
        Flexible(
          child: Text(
            AppLocalizations.of(context).storeRating(reviews.average!.toStringAsFixed(1), reviews.count),
            style: JText.bodyM.copyWith(color: JColors.ink2),
          ),
        ),
      ],
    ],
  );
}
