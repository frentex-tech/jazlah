import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/time/relative_time.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/chat/chat_entry.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_format.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Unblocks a user (the seller of a listing I blocked): chat's own function; a provider so tests can stand in.
final feedUnblockProvider = Provider<Future<void> Function(WidgetRef ref, String userId)>((ref) => unblockUser);

/// «تفاصيل الإعلان» (FED-MOB-1 #152, Figma 131-51080; blocked 131-51100, loading 131-51120, removed 131-51140,
/// error 131-51160): gallery, price, details, seller, description, map, report, and the sticky contact bar.
/// A listing others can't see (404 `FEED_LISTING_NOT_FOUND`) shows the removed or «غير متاح» panel, never an error.
class ListingDetailScreen extends ConsumerStatefulWidget {
  const ListingDetailScreen({required this.id, super.key});

  final String id;

  @override
  ConsumerState<ListingDetailScreen> createState() => _ListingDetailScreenState();
}

class _ListingDetailScreenState extends ConsumerState<ListingDetailScreen> {
  final _pages = PageController();
  int _page = 0;
  bool _busy = false;

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  bool get _signedIn => ref.read(sessionProvider) == SessionStatus.signedIn;

  void _signIn() {
    final here = GoRouterState.of(context).uri.toString();
    unawaited(context.push('${Routes.phone}?from=${Uri.encodeComponent(here)}'));
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() => _busy = true);
    try {
      await action();
    } on Object catch (e) {
      if (mounted) showJToast(context, message: errorText(context, e), kind: JToastKind.error);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _chat() => _signedIn
      ? unawaited(
          _run(() => ref.read(feedChatProvider)(context, ref, contextType: 'feed_listing', contextId: widget.id)),
        )
      : _signIn();

  void _report() => _signedIn
      ? unawaited(_run(() => ref.read(feedReportProvider)(context, ref, targetType: 'listing', targetId: widget.id)))
      : _signIn();

  void _unblock(FeedListingDetail d) => unawaited(
    _run(() async {
      await ref.read(feedUnblockProvider)(ref, d.listing.seller.id);
      ref.invalidate(feedListingDetailProvider(widget.id));
    }),
  );

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final detail = ref.watch(feedListingDetailProvider(widget.id));
    final d = detail.value;

    final Widget body;
    if (d == null && detail.hasError) {
      final error = detail.error!;
      final Widget panel;
      if (FeedNotFoundReason.matches(error)) {
        final reason = FeedNotFoundReason.of(error);
        final (title, text) = switch (reason) {
          FeedNotFoundReason.expired || FeedNotFoundReason.paused => (
            l10n.feedListingUnavailableTitle,
            l10n.feedListingUnavailableBody,
          ),
          // feed.md §4.1: the seller is banned → «محظور», not the removed copy.
          FeedNotFoundReason.sellerBanned => (l10n.feedListingSellerBannedTitle, l10n.feedListingSellerBannedBody),
          // P4M-12: an admin removal names the rules, not the seller; an unknown reason stays neutral.
          FeedNotFoundReason.removed => (l10n.feedListingRemovedTitle, l10n.feedListingAdminRemovedBody),
          FeedNotFoundReason.deleted => (l10n.feedListingRemovedTitle, l10n.feedListingRemovedBody),
          _ => (l10n.feedListingRemovedTitle, l10n.feedListingGoneBody),
        };
        panel = JEmptyState(
          kind: JEmptyStateKind.removed,
          title: title,
          body: text,
          actionLabel: l10n.feedBrowseListings,
          onAction: () => context.go(Routes.feed),
        );
      } else {
        panel = CatalogErrorPanel(
          error: error,
          title: l10n.feedListingErrorTitle,
          body: l10n.feedListingErrorBody,
          onRetry: () => ref.invalidate(feedListingDetailProvider(widget.id)),
        );
      }
      body = Center(child: SingleChildScrollView(child: panel));
    } else if (d == null) {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          Container(
            height: 260,
            decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.lg)),
          ),
          for (var i = 0; i < 4; i++) ...[SizedBox(height: i == 0 ? JSpace.s16 : JSpace.s12), const JSkeletonRow()],
        ],
      );
    } else {
      body = _content(d);
    }

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.feedListingTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(child: body),
            ?_bar(d),
          ],
        ),
      ),
    );
  }

  Widget _content(FeedListingDetail d) {
    final l10n = AppLocalizations.of(context);
    final l = d.listing;
    final perKg = feedPricePerKg(l10n, l.pricePerKgHalalas);
    final km = feedWholeKm(l.distanceKm);
    Widget gap(Widget child, [double top = JSpace.s16]) => Padding(
      padding: EdgeInsets.only(top: top),
      child: child,
    );
    return ListView(
      padding: const EdgeInsets.fromLTRB(JSpace.s16, 0, JSpace.s16, JSpace.s16),
      children: [
        gap(_gallery(l)),
        if (l.images.length > 1) gap(_thumbs(l)),
        gap(Text(l.title, style: JText.h1)),
        gap(
          Wrap(
            spacing: JSpace.s8,
            runSpacing: JSpace.s8,
            // Figma packs the badges to the left in Arabic too (house convention: as drawn).
            alignment: WrapAlignment.end,
            children: [
              JBadge(label: l.type.name.of(l10n.localeName), size: JBadgeSize.s),
              if (l.status == FeedListingStatus.active)
                JBadge(label: l10n.feedAvailable, type: JBadgeType.success, size: JBadgeSize.s)
              else
                JBadge(label: feedListingStatusLabel(l10n, l.status), type: JBadgeType.warning, size: JBadgeSize.s),
            ],
          ),
        ),
        gap(
          Text(
            l10n.productPrice(formatHalalas(l.priceHalalasPerUnit)),
            style: JText.displayL.copyWith(color: JColors.brand),
          ),
        ),
        gap(
          Text(
            [l10n.feedPerUnit(feedUnitWithWeight(l10n, l.unit, l.unitWeightKg)), ?perKg].join(' · '),
            style: JText.bodyM.copyWith(color: JColors.ink2),
          ),
          JSpace.s4,
        ),
        gap(
          _box(
            Column(
              children: [
                for (final (i, (label, value)) in [
                  (l10n.feedAvailableQuantity, feedQuantity(l10n, l.quantity, l.unit)),
                  if (l.minOrderQuantity case final min?) (l10n.feedMinOrder, feedQuantity(l10n, min, l.unit)),
                  (
                    l10n.feedDelivery,
                    !l.deliveryAvailable ? l10n.feedDeliveryNo : (l.deliveryNotes ?? l10n.feedDeliveryYes),
                  ),
                  (l10n.feedPostedAt, relativeTime(l10n, l.createdAt, now: ref.watch(feedClockProvider)())),
                ].indexed) ...[
                  if (i > 0) const SizedBox(height: JSpace.s12),
                  // Figma kv: label at the start, value at the end edge (space between); a long value wraps.
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Flexible(
                        child: Text(label, style: JText.bodyM.copyWith(color: JColors.ink2)),
                      ),
                      const SizedBox(width: JSpace.s12),
                      Flexible(
                        child: Text(value, style: JText.labelM, textAlign: TextAlign.end),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ),
        gap(_seller(l.seller)),
        if (l.description case final text? when text.isNotEmpty) gap(Text(text, style: JText.bodyM)),
        gap(
          IgnorePointer(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(JRadius.md),
              child: SizedBox(
                height: 120,
                child: MapPicker(
                  initial: l.location,
                  onIdle: (_) {},
                  pin: const JMapPin(type: JMapPinType.address),
                  useGoogle: ref.watch(envProvider).hasMapsKey,
                ),
              ),
            ),
          ),
        ),
        gap(
          Text(
            km == null
                ? l10n.feedLocationCity(feedIsolate(l.city))
                : l10n.feedLocationDistance(feedIsolate(l.city), '$km'),
            style: JText.bodyM.copyWith(color: JColors.ink2),
          ),
        ),
        if (!d.isMine)
          gap(
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: JButton(
                label: l10n.feedReportListing,
                variant: JButtonVariant.ghost,
                size: JButtonSize.s,
                onPressed: _busy ? null : _report,
              ),
            ),
          ),
      ],
    );
  }

  Widget _box(Widget child) => Container(
    padding: const EdgeInsets.all(JSpace.s16),
    decoration: BoxDecoration(
      color: JColors.paper,
      borderRadius: BorderRadius.circular(JRadius.md),
      border: Border.all(color: JColors.line),
    ),
    child: child,
  );

  Widget _gallery(FeedListing l) {
    final images = l.images.isEmpty ? const <String?>[null] : [for (final i in l.images) i.url];
    return SizedBox(
      height: 260,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(JRadius.lg),
        child: PageView(
          controller: _pages,
          onPageChanged: (i) => setState(() => _page = i),
          children: [for (final url in images) CatalogImage(url)],
        ),
      ),
    );
  }

  /// Fixed 80×64 thumbnails, gap 12, scrolling sideways past four (Figma 131-51080).
  Widget _thumbs(FeedListing l) {
    return SizedBox(
      height: 64,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: l.images.length,
        separatorBuilder: (_, _) => const SizedBox(width: JSpace.s12),
        itemBuilder: (_, i) => Semantics(
          button: true,
          selected: i == _page,
          label: '${l.title} ${i + 1}',
          child: GestureDetector(
            onTap: () => _pages.jumpToPage(i),
            child: Container(
              width: 80,
              height: 64,
              clipBehavior: Clip.antiAlias,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(JRadius.sm),
                border: i == _page ? Border.all(color: JColors.ember, width: 2) : null,
              ),
              child: CatalogImage(l.images[i].url),
            ),
          ),
        ),
      ),
    );
  }

  Widget _seller(FeedSeller s) {
    final l10n = AppLocalizations.of(context);
    final since = DateFormat.yMMMM(l10n.localeName).format(s.sellerSince.toUtc().add(const Duration(hours: 3)));
    final badge = JBadge(label: l10n.feedVerifiedSeller, type: JBadgeType.success, size: JBadgeSize.s);
    // At the end as drawn; under the name when the row is too narrow for it (a small phone or a large text size).
    final narrow = MediaQuery.sizeOf(context).width < 340 * MediaQuery.textScalerOf(context).scale(1);
    return _box(
      Row(
        children: [
          Container(
            width: 48,
            height: 48,
            alignment: Alignment.center,
            decoration: const BoxDecoration(color: JColors.goldLight, shape: BoxShape.circle),
            child: Text(feedSellerInitial(s.name), style: JText.raw(16, FontWeight.w700, color: JColors.brandDeep)),
          ),
          const SizedBox(width: JSpace.s12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(s.name, style: JText.h3),
                const SizedBox(height: JSpace.s4),
                // One line as drawn (F-3): the name wraps, this ellipsizes.
                Text(
                  l10n.feedSellerSince(since, feedIsolate(s.city)),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: JText.bodyM.copyWith(color: JColors.ink2),
                ),
                if (narrow) ...[const SizedBox(height: JSpace.s8), badge],
              ],
            ),
          ),
          if (!narrow) ...[const SizedBox(width: JSpace.s12), badge],
        ],
      ),
    );
  }

  /// The sticky bar: owner actions, the blocked notice, or chat + call; null when there is nothing to show.
  Widget? _bar(FeedListingDetail? d) {
    if (d == null) return null;
    final l10n = AppLocalizations.of(context);
    final l = d.listing;
    final phone = l.seller.phone;
    final Widget child;
    final chatOn = ref.watch(featureOnProvider(Feature.chat));
    final canChat = chatOn && d.canChat;
    if (d.isMine) {
      const editable = {FeedListingStatus.active, FeedListingStatus.paused, FeedListingStatus.expired};
      child = Row(
        children: [
          Expanded(child: Text(l10n.feedYourListing, style: JText.labelM)),
          if (editable.contains(l.status)) ...[
            const SizedBox(width: JSpace.s12),
            JButton(
              label: l10n.feedActionEdit,
              variant: JButtonVariant.secondary,
              onPressed: () => unawaited(context.push(Routes.feedEdit(l.id))),
            ),
          ],
        ],
      );
    } else if (d.blockedByMe) {
      child = JNotice(
        l10n.feedSellerBlockedNotice,
        actionLabel: l10n.feedUnblock,
        onAction: _busy ? null : () => _unblock(d),
      );
    } else if (canChat || phone != null) {
      final buttons = [
        if (canChat) JButton(label: l10n.feedStartChat, expand: true, loading: _busy, onPressed: _chat),
        if (phone != null)
          JButton(
            label: l10n.feedCall,
            variant: JButtonVariant.secondary,
            expand: true,
            onPressed: () => unawaited(ref.read(urlLauncherProvider)(Uri(scheme: 'tel', path: phone))),
          ),
      ];
      // Side by side as drawn; stacked when two labels can't fit (a 320 phone at a large text size).
      child = LayoutBuilder(
        builder: (context, c) => c.maxWidth < 260 * MediaQuery.textScalerOf(context).scale(1)
            ? Column(mainAxisSize: MainAxisSize.min, spacing: JSpace.s12, children: buttons)
            : Row(
                spacing: JSpace.s12,
                children: [for (final b in buttons) Expanded(child: b)],
              ),
      );
    } else {
      return null;
    }
    return Container(
      padding: EdgeInsets.fromLTRB(
        JSpace.s16,
        JSpace.s16,
        JSpace.s16,
        JSpace.s16 + MediaQuery.viewPaddingOf(context).bottom,
      ),
      decoration: const BoxDecoration(
        color: JColors.paper,
        border: Border(top: BorderSide(color: JColors.line)),
      ),
      child: child,
    );
  }
}
