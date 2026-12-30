import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/time/relative_time.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/chat/chat_entry.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_format.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The ids of the signed-in user's open buy requests (at most 10, so one page): the public board has no `isMine`,
/// and «أرسل عرضك» is hidden on your own request. Empty for a guest.
// shortcut: one extra read per board; drop it if the public FeedBuyRequest ever carries isMine.
final FutureProvider<Set<String>> feedMyOpenRequestIdsProvider = FutureProvider.autoDispose<Set<String>>((ref) async {
  if (ref.watch(sessionProvider) != SessionStatus.signedIn) return const {};
  final page = await ref.watch(feedRepositoryProvider).myBuyRequests(status: FeedBuyRequestStatus.open, limit: 50);
  return {for (final r in page.items) r.request.id};
}, retry: (_, _) => null);

/// moderation.md §5.1: while the user is feed-banned, «أرسل عرضك», «انشر إعلانك» and «انشر طلب شراء» are hidden.
bool feedBannedOf(WidgetRef ref) {
  final me = ref.watch(feedMeProvider).value;
  return (me?.feedBanned ?? false) || me?.sellerStatus == FeedSellerStatus.banned;
}

/// The requests with a «أرسل عرضك» in flight: a second tap is ignored and the card's button spins.
final _responding = ValueNotifier<Set<String>>(const {});

/// Figma 131-50100 request card: «مطلوب 5 طن برسيم» + responses badge, «city · time ago · first name», the budget,
/// needed-by and notes when set, «أرسل عرضك» (hidden when [onRespond] is null or the request is the user's own) and
/// «إبلاغ عن الطلب» (hidden when [onReport] is null or it is the user's own). [onTap] makes the card a button.
/// Paper, line stroke, no shadow.
class FeedBuyRequestCard extends ConsumerWidget {
  const FeedBuyRequestCard({required this.request, super.key, this.onRespond, this.onReport, this.onTap});

  final FeedBuyRequest request;
  final VoidCallback? onRespond;
  final VoidCallback? onReport;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final r = request;
    final chatOn = ref.watch(featureOnProvider(Feature.chat));
    final mine = ref.watch(feedMyOpenRequestIdsProvider).value?.contains(r.id) ?? false;
    final respond = chatOn && onRespond != null && !mine;
    final report = onReport != null && !mine;
    final card = Container(
      padding: const EdgeInsets.all(JSpace.s16),
      decoration: BoxDecoration(
        color: JColors.paper,
        borderRadius: BorderRadius.circular(JRadius.md),
        border: Border.all(color: JColors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Text(feedRequestTitle(l10n, r), style: JText.h3)),
              if (chatOn && r.responsesCount > 0) ...[
                const SizedBox(width: JSpace.s8),
                JBadge(label: l10n.feedResponses(r.responsesCount), type: JBadgeType.info, size: JBadgeSize.s),
              ],
            ],
          ),
          const SizedBox(height: JSpace.s8),
          Text(
            [
              feedIsolate(r.city),
              relativeTime(l10n, r.createdAt, now: ref.watch(feedClockProvider)()),
              feedIsolate(feedRequester(l10n, r)),
            ].join(' · '),
            style: JText.bodyM.copyWith(color: JColors.ink2),
          ),
          // P4M-6: Figma has no request detail screen, so the card carries what the buyer gave (only what is set).
          for (final line in [
            if (r.budgetHalalasPerUnit case final b?)
              '${l10n.feedBudgetRow}: ${feedPrice(l10n, b, r.unit, r.unitWeightKg)}',
            if (r.neededBy case final day?)
              '${l10n.feedNeededByRow}: ${DateFormat('d MMMM', l10n.localeName).format(DateTime.parse(day))}',
          ]) ...[
            const SizedBox(height: JSpace.s4),
            Text(line, style: JText.bodyM.copyWith(color: JColors.ink2)),
          ],
          if (r.notes case final notes? when notes.trim().isNotEmpty) ...[
            const SizedBox(height: JSpace.s4),
            Text(
              notes.trim(),
              style: JText.bodyM.copyWith(color: JColors.ink2),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ],
          if (respond || report) ...[
            const SizedBox(height: JSpace.s8),
            // Both at the edges when they fit, else the report wraps under (small screens, large text).
            SizedBox(
              width: double.infinity,
              child: Wrap(
                alignment: WrapAlignment.spaceBetween,
                spacing: JSpace.s8,
                runSpacing: JSpace.s8,
                children: [
                  if (respond)
                    ValueListenableBuilder(
                      valueListenable: _responding,
                      builder: (_, busy, _) => JButton(
                        label: l10n.feedSendOffer,
                        variant: JButtonVariant.secondary,
                        size: JButtonSize.s,
                        loading: busy.contains(r.id),
                        onPressed: onRespond,
                      ),
                    ),
                  if (report)
                    JButton(
                      label: l10n.feedReportRequest,
                      variant: JButtonVariant.ghost,
                      size: JButtonSize.s,
                      onPressed: onReport,
                    ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
    if (onTap == null) return card;
    return Semantics(
      button: true,
      child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: onTap, child: card),
    );
  }
}

/// «إبلاغ عن الطلب» (P4M-4): a guest goes to sign-in, else the shared report sheet on `buy_request`.
Future<void> reportBuyRequest(BuildContext context, WidgetRef ref, FeedBuyRequest request) async {
  if (ref.read(sessionProvider) != SessionStatus.signedIn) {
    final here = GoRouterState.of(context).uri.toString();
    await context.push('${Routes.phone}?from=${Uri.encodeComponent(here)}');
    return;
  }
  await ref.read(feedReportProvider)(context, ref, targetType: 'buy_request', targetId: request.id);
}

/// «أرسل عرضك» (feed.md §4.5): a guest goes to sign-in, a non-seller to the seller application; a seller responds
/// and the returned conversation opens in chat. Refusals become a toast.
Future<void> respondToBuyRequest(BuildContext context, WidgetRef ref, FeedBuyRequest request) async {
  final l10n = AppLocalizations.of(context);
  if (ref.read(sessionProvider) != SessionStatus.signedIn) {
    final here = GoRouterState.of(context).uri.toString();
    unawaited(context.push('${Routes.phone}?from=${Uri.encodeComponent(here)}'));
    return;
  }
  // One conversation per request, however fast the taps (DoD §5).
  if (_responding.value.contains(request.id)) return;
  _responding.value = {..._responding.value, request.id};
  void toast(String message) => showJToast(context, message: message, kind: JToastKind.error);
  try {
    final me = await ref.read(feedMeProvider.future);
    if (!context.mounted) return;
    if (me?.feedBanned ?? false) return toast(l10n.feedErrBanned);
    if (!(me?.isSeller ?? false)) {
      unawaited(context.push(Routes.feedSellerApply));
      return;
    }
    final c = await ref.read(feedRepositoryProvider).respond(request.id);
    invalidateFeedReads(ref);
    if (!context.mounted) return;
    openChatById(context, c.id, counterpartName: c.counterpartName);
  } on Object catch (e) {
    if (!context.mounted) return;
    final error = ApiError.from(e);
    switch (error.code) {
      case 'FEED_SELLER_REQUIRED':
        invalidateFeedReads(ref);
        unawaited(context.push(Routes.feedSellerApply));
      case 'FEED_BUY_REQUEST_CLOSED' || FeedNotFoundReason.buyRequestNotFound:
        // The request left the board: re-read it so the card goes.
        invalidateFeedReads(ref);
        toast(l10n.feedErrRequestClosed);
      case 'FEED_BANNED':
        invalidateFeedReads(ref);
        toast(l10n.feedErrBanned);
      default:
        // USER_BLOCKED and the rest: the API's own localized message.
        toast(errorText(context, e));
    }
  } finally {
    _responding.value = {..._responding.value}..remove(request.id);
  }
}
