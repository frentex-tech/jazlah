import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/chat/chat_entry.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_format.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_card.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// One «طلباتي» entry (pattern, no Figma frame): the board card, the status badge, the removal reason, and
/// «إغلاق الطلب» when the API allows `close`.
class MyBuyRequestCard extends ConsumerStatefulWidget {
  const MyBuyRequestCard({required this.mine, super.key});

  final MyFeedBuyRequest mine;

  @override
  ConsumerState<MyBuyRequestCard> createState() => _MyBuyRequestCardState();
}

class _MyBuyRequestCardState extends ConsumerState<MyBuyRequestCard> {
  var _busy = false;

  Future<void> _close() async {
    final l10n = AppLocalizations.of(context);
    final ok = await showJDialog(
      context,
      title: l10n.feedCloseRequest,
      body: l10n.feedCloseRequestBody,
      confirmLabel: l10n.feedCloseRequest,
      cancelLabel: l10n.cancel,
      type: JDialogType.destructive,
    );
    if (ok != true || !mounted) return;
    setState(() => _busy = true);
    // The card leaves this tab on the re-read, so the reads go through the container, not this widget's ref.
    final container = ProviderScope.containerOf(context, listen: false);
    try {
      await ref.read(feedRepositoryProvider).closeBuyRequest(widget.mine.request.id);
      if (mounted) showJToast(context, message: l10n.feedRequestClosedToast);
    } on Object {
      if (mounted) showJToast(context, message: l10n.feedErrAction, kind: JToastKind.error);
    } finally {
      // Success or a refusal (the state moved on): every list shows the server's state.
      invalidateFeedReadsIn(container);
      container.invalidate(feedMyOpenRequestIdsProvider);
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final m = widget.mine;
    final r = m.request;
    final (label, badge) = switch (r.status) {
      FeedBuyRequestStatus.open => (l10n.feedStatusOpen, JBadgeType.success),
      FeedBuyRequestStatus.expired => (l10n.feedStatusExpired, JBadgeType.warning),
      FeedBuyRequestStatus.removed => (l10n.feedStatusRemoved, JBadgeType.danger),
      _ => (l10n.feedStatusClosed, JBadgeType.neutral),
    };
    final reason = m.removedReasonCode;
    final note = m.removedNote;
    final chatOn = ref.watch(featureOnProvider(Feature.chat));
    final replies = chatOn && r.responsesCount > 0;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: JSpace.s8,
      children: [
        // P4M-5: the replies are the sellers' conversations about it.
        FeedBuyRequestCard(request: r, onTap: replies ? () => openRequestChats(context, r.id) : null),
        Row(
          spacing: JSpace.s8,
          children: [
            JBadge(label: label, type: badge, size: JBadgeSize.s),
            // The card's own badge shows a count above 0.
            if (chatOn && r.responsesCount == 0)
              Expanded(
                child: Text(l10n.feedResponses(0), style: JText.bodyM.copyWith(color: JColors.ink2)),
              ),
          ],
        ),
        if (r.status == FeedBuyRequestStatus.removed && reason != null)
          JNotice(
            [
              l10n.feedRemovedReason(feedRemovalLabel(l10n, reason)),
              if (note != null && note.isNotEmpty) note,
            ].join('\n'),
          ),
        if (replies || m.allowedActions.contains(FeedBuyRequestAction.close))
          Row(
            children: [
              // R3-2: a visible way into the replies (the card tap stays).
              if (replies)
                JButton(
                  label: l10n.feedViewReplies,
                  variant: JButtonVariant.ghost,
                  size: JButtonSize.s,
                  onPressed: () => openRequestChats(context, r.id),
                ),
              const Spacer(),
              if (m.allowedActions.contains(FeedBuyRequestAction.close))
                JButton(
                  label: l10n.feedCloseRequest,
                  variant: JButtonVariant.ghost,
                  size: JButtonSize.s,
                  loading: _busy,
                  onPressed: _busy ? null : _close,
                ),
            ],
          ),
      ],
    );
  }
}
