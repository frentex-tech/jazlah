import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart' show DateFormat;
import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/wallet/presentation/wallet_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «محفظتي» (CAN-MOB-1 #94): the balance and its history, each order movement linking to the order. No Figma
/// screen: built from the account card and the order cards.
class WalletScreen extends ConsumerStatefulWidget {
  const WalletScreen({super.key});

  @override
  ConsumerState<WalletScreen> createState() => _WalletScreenState();
}

class _WalletScreenState extends ConsumerState<WalletScreen> {
  final List<String?> _cursors = [null];

  Future<void> _refresh() async {
    ref.invalidate(walletBalanceProvider);
    for (final c in _cursors) {
      ref.invalidate(walletPageProvider(c));
    }
    setState(() => _cursors.removeRange(1, _cursors.length));
    try {
      await ref.read(walletPageProvider(null).future);
    } on Object {
      // The error state renders from the provider.
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final balance = ref.watch(walletBalanceProvider);
    final pages = [for (final c in _cursors) ref.watch(walletPageProvider(c))];
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            JAppHeader.page(title: l10n.walletTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(
              child: RefreshIndicator(
                onRefresh: _refresh,
                child: ListView(
                  padding: const EdgeInsets.all(JSpace.s16),
                  physics: const AlwaysScrollableScrollPhysics(),
                  children: [
                    if (balance.hasError && !balance.hasValue)
                      CatalogErrorPanel(
                        error: balance.error!,
                        title: l10n.walletError,
                        body: l10n.ordersErrorBody,
                        onRetry: _refresh,
                      )
                    else
                      _BalanceCard(halalas: balance.value),
                    const SizedBox(height: JSpace.s24),
                    Text(l10n.walletHistory, style: JText.h3),
                    const SizedBox(height: JSpace.s12),
                    for (final (p, page) in pages.indexed)
                      if (page.isLoading && !page.hasValue)
                        const JSkeletonRow()
                      else if (page.hasError)
                        CatalogErrorPanel(
                          error: page.error!,
                          title: l10n.walletError,
                          body: l10n.ordersErrorBody,
                          onRetry: () => ref.invalidate(walletPageProvider(_cursors[p])),
                        )
                      else if (p == 0 && page.value!.items.isEmpty)
                        JEmptyState(kind: JEmptyStateKind.orders, title: l10n.walletEmpty, body: l10n.walletEmptyBody)
                      else
                        for (final t in page.value!.items) ...[_TransactionRow(t), const SizedBox(height: JSpace.s12)],
                    if (pages.last.value?.nextCursor case final cursor?)
                      JButton(
                        label: l10n.walletMore,
                        variant: JButtonVariant.secondary,
                        expand: true,
                        onPressed: () => setState(() => _cursors.add(cursor)),
                      ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _BalanceCard extends StatelessWidget {
  const _BalanceCard({required this.halalas});

  /// Null while loading.
  final int? halalas;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Container(
      padding: const EdgeInsets.all(JSpace.s20),
      decoration: BoxDecoration(color: JColors.brand, borderRadius: BorderRadius.circular(JRadius.md)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(JIcons.wallet, size: 20, color: JColors.goldLight),
              const SizedBox(width: JSpace.s8),
              Flexible(
                child: Text(l10n.walletBalance, style: JText.bodyM.copyWith(color: JColors.goldLight)),
              ),
            ],
          ),
          const SizedBox(height: JSpace.s8),
          Text(
            halalas == null ? '—' : l10n.productPrice(formatHalalas(halalas!)),
            style: JText.displayL.copyWith(color: JColors.paper),
          ),
          const SizedBox(height: JSpace.s4),
          Text(l10n.walletBalanceHint, style: JText.caption.copyWith(color: JColors.sand)),
        ],
      ),
    );
  }
}

class _TransactionRow extends StatelessWidget {
  const _TransactionRow(this.t);

  final WalletTransactionResponseDto t;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final credit = t.amountHalalas > 0;
    // Riyadh time (UTC+3, no daylight saving), like every date the app shows.
    final when = DateFormat('d MMMM y · h:mm a', lang).format(t.createdAt.toUtc().add(const Duration(hours: 3)));
    final orderId = t.orderId;
    final row = CartCard(
      gap: JSpace.s4,
      padding: JSpace.s16,
      children: [
        Row(
          children: [
            Expanded(child: Text(walletKindLabel(l10n, t.kind), style: JText.labelM)),
            Text(
              '${credit ? '+' : '−'} ${l10n.productPrice(formatHalalas(t.amountHalalas.abs()))}',
              style: JText.labelM.copyWith(color: credit ? JColors.success : JColors.ink),
              textDirection: TextDirection.ltr,
            ),
          ],
        ),
        if (t.note case final note? when note.isNotEmpty) Text(note, style: JText.bodyM.copyWith(color: JColors.ink2)),
        Row(
          children: [
            Expanded(
              child: Text(when, style: JText.caption.copyWith(color: JColors.muted)),
            ),
            if (orderId != null) Text(l10n.walletViewOrder, style: JText.caption.copyWith(color: JColors.ember)),
          ],
        ),
      ],
    );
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

String walletKindLabel(AppLocalizations l10n, WalletTransactionResponseDtoKindEnum kind) => switch (kind) {
  WalletTransactionResponseDtoKindEnum.adminCredit => l10n.walletKindAdminCredit,
  WalletTransactionResponseDtoKindEnum.adminDebit => l10n.walletKindAdminDebit,
  WalletTransactionResponseDtoKindEnum.orderPayment => l10n.walletKindOrderPayment,
  WalletTransactionResponseDtoKindEnum.paymentRestored => l10n.walletKindPaymentRestored,
  WalletTransactionResponseDtoKindEnum.orderRefund => l10n.walletKindOrderRefund,
  WalletTransactionResponseDtoKindEnum.charityPayment => l10n.walletKindCharityPayment,
  WalletTransactionResponseDtoKindEnum.visitPayment => l10n.walletKindVisitPayment,
  WalletTransactionResponseDtoKindEnum.visitRefund => l10n.walletKindVisitRefund,
  // shortcut: animal deposits show «أخرى» like on 1.1 (animals.md §10), until MOB-2 #169 adds their labels.
  WalletTransactionResponseDtoKindEnum.animalDepositPayment ||
  WalletTransactionResponseDtoKindEnum.animalDepositRefund ||
  WalletTransactionResponseDtoKindEnum.unknownDefaultOpenApi => l10n.walletKindOther,
};
