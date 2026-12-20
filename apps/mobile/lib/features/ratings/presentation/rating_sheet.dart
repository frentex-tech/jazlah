import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/loyalty/presentation/loyalty_providers.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/features/ratings/presentation/ratings_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The longest comment RAT-API-1 takes.
const maxRatingComment = 500;

/// «كيف كان طلبك؟»: stars for the order, the store and (delivery only) the delivery, and a comment. True once
/// rated; closing it otherwise counts a dismissal for the order page's own prompt.
Future<bool> showRatingSheet(
  BuildContext context,
  WidgetRef ref, {
  required String orderId,
  required bool delivery,
}) async {
  final prefs = ref.read(prefsProvider);
  final l10n = AppLocalizations.of(context);
  // true: rated; false: the order turned out not received yet; null: closed.
  final rated = await showJBottomSheet<bool>(
    context,
    title: l10n.ratingSheetTitle,
    builder: (_) => RatingForm(orderId: orderId, delivery: delivery),
  );
  if (rated == null) await countRatingDismissal(prefs, orderId);
  if (context.mounted && rated != null) {
    rated
        ? showJToast(context, message: l10n.ratingThanks)
        : showJToast(context, message: l10n.ratingNotReceived, kind: JToastKind.error);
  }
  return rated ?? false;
}

class RatingForm extends ConsumerStatefulWidget {
  const RatingForm({required this.orderId, required this.delivery, super.key});

  final String orderId;
  final bool delivery;

  @override
  ConsumerState<RatingForm> createState() => _RatingFormState();
}

class _RatingFormState extends ConsumerState<RatingForm> {
  final _comment = TextEditingController();
  int? _order;
  int? _vendor;
  int? _delivery;
  bool _busy = false;

  @override
  void dispose() {
    _comment.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    final l10n = AppLocalizations.of(context);
    setState(() => _busy = true);
    try {
      await ref.read(ratingsRepositoryProvider).rate(
        widget.orderId,
        (
          order: _order!,
          vendor: _vendor!,
          delivery: widget.delivery ? _delivery : null,
          comment: _comment.text,
        ),
      );
      _done();
    } on Object catch (e) {
      if (!mounted) return;
      switch (ApiError.from(e).code) {
        // Rated already (another device): the order page drops the prompt.
        case 'RATING_ALREADY_EXISTS':
          _done();
        case 'RATING_ORDER_NOT_RECEIVED':
          ref.invalidate(orderDetailProvider(widget.orderId));
          Navigator.of(context).pop(false);
        // Ratings turned off meanwhile (the flags refresh, so the button goes): say so and close.
        case 'FEATURE_DISABLED':
          showJToast(context, message: l10n.featureUnavailable, kind: JToastKind.error);
          Navigator.of(context).pop();
        default:
          setState(() => _busy = false);
          showJToast(context, message: l10n.ratingFailed, kind: JToastKind.error);
      }
    }
  }

  void _done() {
    if (!mounted) return;
    ref
      ..invalidate(orderRatingProvider(widget.orderId))
      ..invalidate(pointsProvider);
    Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final points = ref.watch(featureOnProvider(Feature.loyalty))
        ? ref.watch(pointsProvider).value?.bonuses['rating'] ?? 0
        : 0;
    final ready = _order != null && _vendor != null;
    return Flexible(
      child: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (points > 0) ...[
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: JBadge(label: l10n.ratingPoints(points), icon: JIcons.starFill, type: JBadgeType.info),
              ),
              const SizedBox(height: JSpace.s16),
            ],
            StarsInput(label: l10n.ratingOrder, value: _order, onChanged: (v) => setState(() => _order = v)),
            StarsInput(label: l10n.ratingVendor, value: _vendor, onChanged: (v) => setState(() => _vendor = v)),
            if (widget.delivery)
              StarsInput(label: l10n.ratingDelivery, value: _delivery, onChanged: (v) => setState(() => _delivery = v)),
            const SizedBox(height: JSpace.s8),
            JTextField(
              controller: _comment,
              label: l10n.ratingComment,
              placeholder: l10n.ratingCommentHint,
              maxLines: 3,
              enabled: !_busy,
              inputFormatters: [LengthLimitingTextInputFormatter(maxRatingComment)],
            ),
            const SizedBox(height: JSpace.s16),
            JButton(label: l10n.ratingSend, expand: true, loading: _busy, onPressed: ready && !_busy ? _send : null),
          ],
        ),
      ),
    );
  }
}

/// A label and five 48px star buttons; [value] null until one is tapped.
class StarsInput extends StatelessWidget {
  const StarsInput({required this.label, required this.value, required this.onChanged, super.key});

  final String label;
  final int? value;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Row(
      children: [
        Expanded(child: Text(label, style: JText.labelM)),
        for (var n = 1; n <= 5; n++)
          Semantics(
            button: true,
            selected: value == n,
            label: '$label ${l10n.ratingStars(n)}',
            excludeSemantics: true,
            child: InkResponse(
              onTap: () => onChanged(n),
              radius: 24,
              child: SizedBox.square(
                dimension: 48,
                child: Icon(
                  n <= (value ?? 0) ? JIcons.starFill : JIcons.star,
                  size: 28,
                  color: n <= (value ?? 0) ? JColors.goldText : JColors.muted,
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/// Read-only stars for a review.
class StarsRow extends StatelessWidget {
  const StarsRow(this.stars, {super.key, this.size = 16});

  final int stars;
  final double size;

  @override
  Widget build(BuildContext context) => Semantics(
    label: AppLocalizations.of(context).ratingStars(stars),
    excludeSemantics: true,
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var n = 1; n <= 5; n++)
          Icon(
            n <= stars ? JIcons.starFill : JIcons.star,
            size: size,
            color: n <= stars ? JColors.goldText : JColors.muted,
          ),
      ],
    ),
  );
}
