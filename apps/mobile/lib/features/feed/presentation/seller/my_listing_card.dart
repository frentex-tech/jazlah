import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/complaints/presentation/complaint_widgets.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_format.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// One «إعلاناتي» entry (Figma 131-52225 «منشور»): the listing card, the status badge with views · chats (or the
/// end date), the removal reason, then the buttons the API allows (`allowedActions`).
class MyListingCard extends ConsumerStatefulWidget {
  const MyListingCard({required this.mine, this.readOnly = false, super.key});

  final MyFeedListing mine;

  /// A banned seller: only the take-down actions a ban still allows (feed.md K-11: pause, delete).
  final bool readOnly;

  @override
  ConsumerState<MyListingCard> createState() => _MyListingCardState();
}

class _MyListingCardState extends ConsumerState<MyListingCard> {
  FeedListingAction? _busy;

  Future<void> _run(FeedListingAction action) async {
    final l10n = AppLocalizations.of(context);
    final id = widget.mine.listing.id;
    if (action == FeedListingAction.edit) {
      await context.push(Routes.feedEdit(id));
      return;
    }
    if (action == FeedListingAction.delete) {
      final ok = await showJDialog(
        context,
        title: l10n.feedDeleteTitle,
        body: l10n.feedDeleteBody,
        confirmLabel: l10n.delete,
        cancelLabel: l10n.cancel,
        type: JDialogType.destructive,
      );
      if (ok != true || !mounted) return;
    }
    setState(() => _busy = action);
    final repo = ref.read(feedRepositoryProvider);
    // Taken now: a tab switch mid-action unmounts the card, and the re-read must still happen.
    final container = ProviderScope.containerOf(context, listen: false);
    try {
      final (Future<MyFeedListing> call, String done) = switch (action) {
        FeedListingAction.pause => (repo.pauseListing(id), l10n.feedPausedToast),
        FeedListingAction.resume => (repo.resumeListing(id), l10n.feedResumedToast),
        FeedListingAction.renew => (repo.renewListing(id), l10n.feedRenewedToast),
        _ => (repo.deleteListing(id), l10n.feedDeletedToast),
      };
      await call;
      if (!mounted) return;
      showJToast(context, message: done);
    } on Object catch (e) {
      if (!mounted) return;
      final error = ApiError.from(e);
      final details = error.details;
      final message = switch (error.code) {
        'FEED_LISTING_LIMIT' => l10n.feedErrListingLimit(
          (details is Map ? details['max'] as int? : null) ?? ref.read(feedMeProvider).value?.maxActiveListings ?? 0,
        ),
        'FEED_BANNED' => l10n.feedErrBanned,
        _ => l10n.feedErrAction,
      };
      showJToast(context, message: message, kind: JToastKind.error);
    } finally {
      // Success or a refusal (409: the state moved on): every list and count shows the server's state.
      invalidateFeedReadsIn(container);
      if (mounted) setState(() => _busy = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = l10n.localeName;
    final m = widget.mine;
    final l = m.listing;
    final status = l.status;
    final badge = switch (status) {
      FeedListingStatus.active => JBadgeType.success,
      FeedListingStatus.expired => JBadgeType.warning,
      FeedListingStatus.removed || FeedListingStatus.deleted => JBadgeType.danger,
      _ => JBadgeType.neutral,
    };
    final ends = DateFormat('d MMMM', lang).format(l.expiresAt.toUtc().add(const Duration(hours: 3)));
    final chatOn = ref.watch(featureOnProvider(Feature.chat));
    final stats = chatOn
        ? l10n.feedJoin(l10n.feedViews(m.viewsCount), l10n.feedConversations(m.conversationsCount))
        : l10n.feedViews(m.viewsCount);
    final line = switch (status) {
      FeedListingStatus.expired => l10n.feedExpiredOn(ends),
      // Live ones show when they end, so «تجديد» visibly moves it (P4M-3).
      FeedListingStatus.active || FeedListingStatus.paused => l10n.feedJoin(stats, l10n.feedExpiresOn(ends)),
      _ => stats,
    };
    final actions = widget.readOnly
        ? m.allowedActions.where(const {FeedListingAction.pause, FeedListingAction.delete}.contains).toList()
        : m.allowedActions;
    final reason = m.removedReasonCode;
    final note = m.removedNote;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: JSpace.s8,
      children: [
        Container(
          padding: const EdgeInsets.all(JSpace.s12),
          decoration: BoxDecoration(
            color: JColors.paper,
            borderRadius: BorderRadius.circular(JRadius.md),
            border: Border.all(color: JColors.line),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: JSpace.s12,
            children: [
              ComplaintPhoto(l.images.firstOrNull?.url ?? '', width: 96, height: 96),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: JSpace.s4,
                  children: [
                    Text(l.title, style: JText.h3, maxLines: 2, overflow: TextOverflow.ellipsis),
                    // The owner view has no distance (feed.md §3.4): the city only.
                    Text(l.city, style: JText.bodyM.copyWith(color: JColors.ink2)),
                    Text(
                      feedPrice(l10n, l.priceHalalasPerUnit, l.unit, l.unitWeightKg),
                      style: JText.labelM.copyWith(color: JColors.brand),
                    ),
                    JBadge(label: l.type.name.of(lang), size: JBadgeSize.s),
                  ],
                ),
              ),
            ],
          ),
        ),
        Row(
          spacing: JSpace.s8,
          children: [
            JBadge(label: feedListingStatusLabel(l10n, status), type: badge, size: JBadgeSize.s),
            Expanded(
              child: Text(line, style: JText.bodyM.copyWith(color: JColors.ink2)),
            ),
          ],
        ),
        if (status == FeedListingStatus.removed && reason != null)
          JNotice(
            [
              l10n.feedRemovedReason(feedRemovalLabel(l10n, reason)),
              if (note != null && note.isNotEmpty) note,
            ].join('\n'),
          ),
        if (actions.isNotEmpty)
          // Packed at the end (left in Arabic), as Figma's «تعديل» / «إيقاف».
          Wrap(
            alignment: WrapAlignment.end,
            spacing: JSpace.s8,
            runSpacing: JSpace.s8,
            children: [
              for (final a in actions)
                JButton(
                  label: switch (a) {
                    FeedListingAction.edit => l10n.feedActionEdit,
                    FeedListingAction.pause => l10n.feedActionPause,
                    FeedListingAction.resume => l10n.feedActionResume,
                    FeedListingAction.renew => l10n.feedActionRenew,
                    FeedListingAction.delete => l10n.delete,
                  },
                  variant: a == FeedListingAction.edit ? JButtonVariant.secondary : JButtonVariant.ghost,
                  size: JButtonSize.s,
                  loading: _busy == a,
                  onPressed: _busy == null ? () => _run(a) : null,
                ),
            ],
          ),
      ],
    );
  }
}
