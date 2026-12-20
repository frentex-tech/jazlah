import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/complaints/domain/complaint.dart';
import 'package:jazlah/features/complaints/presentation/complaint_widgets.dart';
import 'package:jazlah/features/complaints/presentation/complaints_providers.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «شكاواي» (CAN-MOB-1 #94, Figma 135-65848; loading 135-65884, empty 135-65927, error 135-65980).
class ComplaintsScreen extends ConsumerWidget {
  const ComplaintsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final list = ref.watch(complaintsProvider);
    final now = ref.watch(ordersClockProvider)();
    final Widget body;
    if (list.hasError && !list.hasValue) {
      body = Center(
        child: CatalogErrorPanel(
          error: list.error!,
          title: l10n.complaintsError,
          body: l10n.ordersErrorBody,
          onRetry: () => ref.invalidate(complaintsProvider),
        ),
      );
    } else if (list.value case final items?) {
      body = items.isEmpty
          ? Center(
              child: JEmptyState(
                kind: JEmptyStateKind.orders,
                title: l10n.complaintsEmpty,
                body: l10n.complaintsEmptyBody,
              ),
            )
          : RefreshIndicator(
              onRefresh: () => ref.refresh(complaintsProvider.future),
              child: ListView(
                padding: const EdgeInsets.all(JSpace.s16),
                physics: const AlwaysScrollableScrollPhysics(),
                children: [
                  for (final c in items) ...[
                    Semantics(
                      button: true,
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () => context.push(Routes.complaint(c.id)),
                        child: CartCard(
                          gap: JSpace.s8,
                          padding: JSpace.s16,
                          children: [
                            Row(
                              children: [
                                Expanded(child: Text(l10n.complaintNumber(c.number), style: JText.h3)),
                                complaintStatusBadge(l10n, c.status),
                              ],
                            ),
                            Text(
                              '${complaintTypeLabel(l10n, c.type)} · ${l10n.ordersNumber(c.orderNumber)}',
                              style: JText.bodyM.copyWith(color: JColors.ink2),
                            ),
                            Text(
                              complaintWhen(context, c.createdAt, now),
                              style: JText.bodyM.copyWith(color: JColors.ink2),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: JSpace.s12),
                  ],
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
        ],
      );
    }
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            JAppHeader.page(title: l10n.complaintsTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(child: body),
          ],
        ),
      ),
    );
  }
}

/// «حالة الشكوى» (Figma 135-65609; resolved 135-65664, loading 135-65741, error 135-65797).
class ComplaintScreen extends ConsumerWidget {
  const ComplaintScreen({required this.id, super.key});

  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final complaint = ref.watch(complaintProvider(id));
    final now = ref.watch(ordersClockProvider)();
    final Widget body;
    if (complaint.hasError && !complaint.hasValue) {
      final missing = ApiError.from(complaint.error!).code == 'NOT_FOUND';
      body = Center(
        child: !missing
            ? CatalogErrorPanel(
                error: complaint.error!,
                title: l10n.complaintsError,
                body: l10n.ordersErrorBody,
                onRetry: () => ref.invalidate(complaintProvider(id)),
              )
            : JEmptyState(
                kind: missing ? JEmptyStateKind.denied : JEmptyStateKind.error,
                title: missing ? l10n.complaintNotFound : l10n.complaintsError,
                body: missing ? l10n.complaintNotFoundBody : l10n.ordersErrorBody,
                actionLabel: missing ? l10n.back : l10n.retry,
                onAction: missing ? () => popOrHome(context) : () => ref.invalidate(complaintProvider(id)),
              ),
      );
    } else if (complaint.value case final c?) {
      Widget step(String title, String body) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: JText.labelM),
          const SizedBox(height: JSpace.s4),
          Text(body, style: JText.bodyM.copyWith(color: JColors.ink2)),
        ],
      );
      final decision = switch (c) {
        Complaint(
          status: ComplaintStatus.resolved || ComplaintStatus.rejected,
          :final resolution,
          :final refundHalalas,
          :final refundToCard,
        ) =>
          [
            if (resolution != null && resolution.isNotEmpty) resolution,
            if (refundHalalas != null && refundHalalas > 0)
              (refundToCard ? l10n.complaintRefundedCard : l10n.complaintRefunded)(
                l10n.productPrice(formatHalalas(refundHalalas)),
              ),
          ].join('\n'),
        _ => l10n.complaintDecisionPending,
      };
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          CartCard(
            gap: JSpace.s8,
            padding: JSpace.s16,
            children: [
              Row(
                children: [
                  Expanded(child: Text(l10n.complaintNumber(c.number), style: JText.h3)),
                  complaintStatusBadge(l10n, c.status),
                ],
              ),
              Text(
                [
                  complaintTypeLabel(l10n, c.type),
                  l10n.ordersNumber(c.orderNumber),
                  l10n.complaintSubmitted(complaintWhen(context, c.createdAt, now)),
                ].join(' · '),
                style: JText.bodyM.copyWith(color: JColors.ink2),
              ),
            ],
          ),
          const SizedBox(height: JSpace.s12),
          CartCard(
            gap: JSpace.s16,
            padding: JSpace.s16,
            children: [
              step(l10n.complaintReceived, complaintWhen(context, c.createdAt, now)),
              step(l10n.complaintReview, c.status.done ? l10n.complaintReviewDone : l10n.complaintReviewEta),
              step(
                c.status == ComplaintStatus.rejected ? l10n.complaintDecisionRejected : l10n.complaintDecision,
                decision.isEmpty ? l10n.complaintReviewDone : decision,
              ),
            ],
          ),
          if (c.photos.isNotEmpty) ...[
            const SizedBox(height: JSpace.s12),
            CartCard(
              gap: JSpace.s12,
              padding: JSpace.s16,
              children: [
                Text(l10n.complaintAttached, style: JText.labelM),
                Wrap(
                  spacing: JSpace.s8,
                  runSpacing: JSpace.s8,
                  children: [for (final p in c.photos) ComplaintPhoto(p, width: 100, height: 80)],
                ),
              ],
            ),
          ],
        ],
      );
    } else {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: const [
          JSkeletonRow(),
          SizedBox(height: JSpace.s12),
          JSkeletonRow(),
        ],
      );
    }
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            JAppHeader.page(title: l10n.complaintTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(child: body),
          ],
        ),
      ),
    );
  }
}
