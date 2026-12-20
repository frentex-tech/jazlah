import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart' show DateFormat, NumberFormat;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/charity/data/charity_repository.dart';
import 'package:jazlah/features/charity/domain/charity.dart';
import 'package:jazlah/features/charity/presentation/charity_providers.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/loyalty/presentation/loyalty_providers.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';
import 'package:jazlah/features/payment/presentation/payment_widgets.dart';
import 'package:jazlah/features/wallet/presentation/wallet_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Points a contribution earns: the `charity_contribution` bonus, paid once per contribution whatever the shares;
/// 0 with `loyalty` off or unread.
int _pointsFor(WidgetRef ref) => ref.watch(featureOnProvider(Feature.loyalty))
    ? ref.watch(pointsProvider).value?.bonuses['charity_contribution'] ?? 0
    : 0;

/// The choice carried from «اختيار السهم» to «النيّة».
@immutable
class CharityChoice {
  const CharityChoice(this.sacrifice, this.shares);

  final CharitySacrifice sacrifice;
  final int shares;

  int get total => sacrifice.priceHalalasPerShare * shares;
}

String _price(AppLocalizations l10n, int halalas) => l10n.productPrice(formatHalalas(halalas));

String charityAnimalLabel(AppLocalizations l10n, CharityAnimal a) => switch (a) {
  CharityAnimal.camel => l10n.charityCamel,
  CharityAnimal.cow => l10n.charityCalf,
  CharityAnimal.sheep => l10n.charitySheep,
};

String _batchLabel(AppLocalizations l10n, CharitySacrifice s) =>
    l10n.charityBatch(charityAnimalLabel(l10n, s.animal), s.number);

Widget _scaffold(BuildContext context, String title, Widget body, {Widget? footer, VoidCallback? onBack}) {
  final l10n = AppLocalizations.of(context);
  return Scaffold(
    body: SafeArea(
      bottom: false,
      child: Column(
        children: [
          JAppHeader.page(title: title, cartLabel: l10n.cart, onBack: onBack ?? () => popOrHome(context)),
          Expanded(child: body),
          if (footer != null)
            Padding(
              padding: EdgeInsets.fromLTRB(
                JSpace.s16,
                0,
                JSpace.s16,
                JSpace.s16 + MediaQuery.viewPaddingOf(context).bottom,
              ),
              child: footer,
            ),
        ],
      ),
    ),
  );
}

Widget _loading() => ListView(
  padding: const EdgeInsets.all(JSpace.s16),
  children: const [
    JSkeletonRow(),
    SizedBox(height: JSpace.s12),
    JSkeletonRow(),
    SizedBox(height: JSpace.s12),
    JSkeletonRow(),
  ],
);

Widget _error(AppLocalizations l10n, Object error, VoidCallback retry) => Center(
  child: CatalogErrorPanel(error: error, title: l10n.charityError, body: l10n.ordersErrorBody, onRetry: retry),
);

/// The rounded photo used across the flow (an API URL or a bundled asset); sand while missing.
Widget _photo(String? url, double w, double h, {double radius = JRadius.sm}) => ClipRRect(
  borderRadius: BorderRadius.circular(radius),
  child: SizedBox(width: w, height: h, child: CatalogImage(url)),
);

/// The section's photos. Placeholders until the client's own: drop them at
/// `assets/images/charity/{hero,camel,calf,sheep}.jpg` (3x) and point these at them.
abstract final class CharityImages {
  static const hero = 'assets/images/butchers.jpg';
  static const Map<CharityAnimal, String> animals = {};
}

/// «سبع حاشي», «سبع عجل», «ذبيحة غنم كاملة» (Figma 352-33831); the batch label for any other split.
String charityOptionName(AppLocalizations l10n, CharitySacrifice s) => switch ((s.animal, s.totalShares)) {
  (CharityAnimal.camel, 7) => l10n.charityCamelSeventh,
  (CharityAnimal.cow, 7) => l10n.charityCalfSeventh,
  (CharityAnimal.sheep, 1) => l10n.charityWholeSheep,
  _ => _batchLabel(l10n, s),
};

Widget _animalThumb(CharityAnimal a) => switch (CharityImages.animals[a]) {
  final url? => _photo(url, 60, 60),
  null => _animalIcon(),
};

Widget _animalIcon() => Container(
  width: 44,
  height: 44,
  decoration: const BoxDecoration(color: JColors.sand, shape: BoxShape.circle),
  child: const Icon(JIcons.pawPrint, size: 22, color: JColors.brand),
);

/// The Sahm Al-Khair row on the Services tab (Figma 227-43938), shown only with the `charity` flag.
class CharityServiceCard extends ConsumerWidget {
  const CharityServiceCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final open = ref.watch(openSacrificesProvider).value?.where((s) => s.available).firstOrNull;
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => context.push(Routes.charity),
        child: CartCard(
          gap: 0,
          padding: JSpace.s16,
          children: [
            Row(
              children: [
                _animalIcon(),
                const SizedBox(width: JSpace.s12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(l10n.charityTitle, style: JText.h3),
                      Text(
                        open == null ? l10n.charityTagline : l10n.charityServiceLine(open.remainingShares, open.number),
                        style: JText.bodyM.copyWith(color: JColors.ink2),
                      ),
                    ],
                  ),
                ),
                Icon(
                  Directionality.of(context) == TextDirection.rtl ? JIcons.caretLeft : JIcons.caretRight,
                  size: 16,
                  color: JColors.muted,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// «سهم الخير» (CHR-MOB-1 #180, Figma 352-33711; loading 352-39755, empty 352-39866, error 352-39955).
class CharityScreen extends ConsumerWidget {
  const CharityScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final sacrifices = ref.watch(openSacrificesProvider);
    final Widget body;
    if (sacrifices.hasError && !sacrifices.hasValue) {
      body = _error(l10n, sacrifices.error!, () => ref.invalidate(openSacrificesProvider));
    } else if (sacrifices.value case final list?) {
      final featured = list.where((s) => s.available).firstOrNull;
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          const _Hero(),
          const SizedBox(height: JSpace.s16),
          if (featured == null)
            JEmptyState(kind: JEmptyStateKind.search, title: l10n.charityEmpty, body: l10n.charityEmptyBody)
          else
            _BatchCard(sacrifice: featured),
          if (ref.watch(charityStatsProvider).value case final stats?) ...[
            const SizedBox(height: JSpace.s24),
            Text(l10n.charityMonthTitle, style: JText.h3),
            const SizedBox(height: JSpace.s12),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (final (i, (n, label)) in [
                  (stats.sacrificesExecuted, l10n.charityMonthSacrifices),
                  (stats.familiesServed, l10n.charityMonthFamilies),
                  (stats.shares, l10n.charityMonthShares),
                ].indexed) ...[
                  if (i > 0) const SizedBox(width: JSpace.s8),
                  Expanded(
                    child: _Stat(value: NumberFormat.decimalPattern('en').format(n), label: label),
                  ),
                ],
              ],
            ),
          ],
          const SizedBox(height: JSpace.s24),
          Text(l10n.charityHowTitle, style: JText.h3),
          const SizedBox(height: JSpace.s12),
          CartCard(
            gap: JSpace.s16,
            padding: JSpace.s16,
            children: [
              for (final (i, (title, body)) in [
                (l10n.charityHow1, l10n.charityHow1Body),
                (l10n.charityHow2, l10n.charityHow2Body),
                (l10n.charityHow3, l10n.charityHow3Body),
                (l10n.charityHow4, l10n.charityHow4Body),
              ].indexed)
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(title, style: JText.labelM),
                          Text(body, style: JText.bodyM.copyWith(color: JColors.ink2)),
                        ],
                      ),
                    ),
                    const SizedBox(width: JSpace.s12),
                    Container(
                      width: 32,
                      height: 32,
                      alignment: Alignment.center,
                      decoration: const BoxDecoration(color: JColors.brand, shape: BoxShape.circle),
                      child: Text('${i + 1}', style: JText.labelM.copyWith(color: JColors.goldLight)),
                    ),
                  ],
                ),
            ],
          ),
        ],
      );
    } else {
      body = _loading();
    }
    return _scaffold(context, l10n.charityTitle, body);
  }
}

class _Hero extends StatelessWidget {
  const _Hero();

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return ClipRRect(
      borderRadius: BorderRadius.circular(JRadius.md),
      child: SizedBox(
        height: 170,
        child: Stack(
          fit: StackFit.expand,
          children: [
            const CatalogImage(CharityImages.hero),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Color(0x00000000), Color(0xB3240709)],
                ),
              ),
            ),
            PositionedDirectional(
              start: JSpace.s16,
              end: JSpace.s16,
              bottom: JSpace.s16,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  JBadge(label: l10n.charityOngoing, icon: JIcons.starFill),
                  const SizedBox(height: JSpace.s8),
                  Text(l10n.charityTitle, style: JText.displayL.copyWith(color: JColors.paper)),
                  Text(l10n.charityTagline, style: JText.bodyM.copyWith(color: JColors.sand)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _BatchCard extends StatelessWidget {
  const _BatchCard({required this.sacrifice});

  final CharitySacrifice sacrifice;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final s = sacrifice;
    return Container(
      padding: const EdgeInsets.all(JSpace.s16),
      decoration: BoxDecoration(color: JColors.brand, borderRadius: BorderRadius.circular(JRadius.md)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(_batchLabel(l10n, s), style: JText.h3.copyWith(color: JColors.paper)),
          const SizedBox(height: JSpace.s12),
          Row(
            children: [
              for (var i = 0; i < s.totalShares; i++) ...[
                if (i > 0) const SizedBox(width: 6),
                Expanded(
                  child: Container(
                    height: 6,
                    decoration: BoxDecoration(
                      color: i < s.takenShares ? JColors.goldLight : JColors.paper,
                      borderRadius: BorderRadius.circular(JRadius.pill),
                    ),
                  ),
                ),
              ],
            ],
          ),
          const SizedBox(height: JSpace.s8),
          Row(
            children: [
              Expanded(
                child: Text(
                  l10n.charitySharesOf(s.takenShares, s.totalShares),
                  style: JText.caption.copyWith(color: JColors.sand),
                ),
              ),
              Text(l10n.charitySharesLeft(s.remainingShares), style: JText.caption.copyWith(color: JColors.goldLight)),
            ],
          ),
          const SizedBox(height: JSpace.s16),
          Semantics(
            button: true,
            child: GestureDetector(
              onTap: () => context.push(Routes.charityChoose),
              child: Container(
                height: 48,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: JColors.paper, borderRadius: BorderRadius.circular(JRadius.md)),
                child: Text(
                  l10n.charityContribute(_price(l10n, s.priceHalalasPerShare)),
                  style: JText.labelM.copyWith(color: JColors.brand),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat({required this.value, required this.label});

  final String value;
  final String label;

  @override
  Widget build(BuildContext context) => CartCard(
    gap: JSpace.s4,
    padding: JSpace.s16,
    children: [
      Text(value, style: JText.h2, textAlign: TextAlign.center),
      Text(
        label,
        style: JText.caption.copyWith(color: JColors.ink2),
        textAlign: TextAlign.center,
      ),
    ],
  );
}

/// «اختيار السهم» (Figma 352-33831): the open batch, then how many shares (up to what is left; the API refuses
/// more than its per-contribution maximum).
class CharityChooseScreen extends ConsumerStatefulWidget {
  const CharityChooseScreen({super.key});

  @override
  ConsumerState<CharityChooseScreen> createState() => _CharityChooseScreenState();
}

class _CharityChooseScreenState extends ConsumerState<CharityChooseScreen> {
  String? _id;
  int _shares = 1;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final sacrifices = ref.watch(openSacrificesProvider);
    final list = sacrifices.value;
    if (list == null) {
      return _scaffold(
        context,
        l10n.charityChooseTitle,
        sacrifices.hasError
            ? _error(l10n, sacrifices.error!, () => ref.invalidate(openSacrificesProvider))
            : _loading(),
      );
    }
    final available = list.where((s) => s.available).toList();
    final chosen = available.where((s) => s.id == _id).firstOrNull ?? available.firstOrNull;
    final max = chosen?.shareCap ?? 1;
    final shares = _shares.clamp(1, max);
    final total = (chosen?.priceHalalasPerShare ?? 0) * shares;
    return _scaffold(
      context,
      l10n.charityChooseTitle,
      ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          Text(l10n.charityChooseHeading, style: JText.h2),
          const SizedBox(height: JSpace.s16),
          if (available.isEmpty)
            JEmptyState(kind: JEmptyStateKind.search, title: l10n.charityEmpty, body: l10n.charityEmptyBody),
          for (final s in available) ...[
            Semantics(
              button: true,
              selected: s == chosen,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => setState(() {
                  _id = s.id;
                  _shares = 1;
                }),
                child: Container(
                  padding: const EdgeInsets.all(JSpace.s12),
                  decoration: BoxDecoration(
                    color: JColors.paper,
                    borderRadius: BorderRadius.circular(JRadius.md),
                    border: s == chosen ? Border.all(color: JColors.ember, width: 2) : Border.all(color: JColors.line),
                  ),
                  child: Row(
                    children: [
                      _animalThumb(s.animal),
                      const SizedBox(width: JSpace.s12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(charityOptionName(l10n, s), style: JText.labelM),
                            Text(
                              s.shared ? l10n.charityOnFull(s.totalShares) : l10n.charityWhole,
                              style: JText.caption.copyWith(color: JColors.ink2),
                            ),
                          ],
                        ),
                      ),
                      Text(
                        _price(l10n, s.priceHalalasPerShare),
                        style: JText.labelM.copyWith(color: s == chosen ? JColors.ember : JColors.ink),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(height: JSpace.s12),
          ],
          if (chosen != null && chosen.shared)
            CartCard(
              gap: 0,
              padding: JSpace.s16,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(l10n.charityShareCount, style: JText.labelM),
                          Text(
                            l10n.charityLeftInBatch(chosen.remainingShares),
                            style: JText.caption.copyWith(color: JColors.ink2),
                          ),
                        ],
                      ),
                    ),
                    JStepper(
                      value: shares,
                      max: max,
                      decreaseLabel: l10n.charityFewer,
                      increaseLabel: l10n.charityMore,
                      onChanged: (v) => setState(() => _shares = v),
                    ),
                  ],
                ),
              ],
            ),
          const SizedBox(height: JSpace.s12),
          Container(
            padding: const EdgeInsets.all(JSpace.s12),
            decoration: BoxDecoration(color: JColors.infoBg, borderRadius: BorderRadius.circular(JRadius.md)),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Text(l10n.charityRule, style: JText.bodyM.copyWith(color: JColors.info)),
                ),
                const SizedBox(width: JSpace.s8),
                const Icon(JIcons.info, size: 18, color: JColors.info),
              ],
            ),
          ),
        ],
      ),
      footer: JButton(
        label: l10n.charityNext(_price(l10n, total)),
        expand: true,
        onPressed: chosen == null
            ? null
            : () => context.push(Routes.charityIntention, extra: CharityChoice(chosen, shares)),
      ),
    );
  }
}

/// The four «عن من» chips of Figma 352-33928; the API keeps only `self` or `on_behalf` with the name.
enum _For { parents, deceased, gift, self }

/// «النيّة والإهداء» (Figma 352-33928): for whom and the name, then pay.
class CharityIntentionScreen extends ConsumerStatefulWidget {
  const CharityIntentionScreen({required this.choice, super.key});

  final CharityChoice choice;

  /// How often the contribution is read after the hosted page.
  static const pollEvery = Duration(seconds: 2);

  @override
  ConsumerState<CharityIntentionScreen> createState() => _CharityIntentionScreenState();
}

class _CharityIntentionScreenState extends ConsumerState<CharityIntentionScreen> {
  _For _for = _For.parents;
  final _name = TextEditingController();
  bool _busy = false;
  String? _method;

  @override
  void initState() {
    super.initState();
    _name.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  bool get _self => _for == _For.self;

  /// The API takes 2 to 100 characters with `on_behalf`.
  bool get _named => _self || _name.text.trim().length >= 2;

  /// The contribution's idempotency key: kept while the answer may have been lost (no answer, or one we could
  /// not read), so the retry contributes once; a new one after any answer, so a changed name is a new request.
  String _key = newIdempotencyKey();

  Future<void> _pay(String method) async {
    final l10n = AppLocalizations.of(context);
    final repo = ref.read(charityRepositoryProvider);
    setState(() => _busy = true);
    try {
      final r = await repo.contribute(
        sacrificeId: widget.choice.sacrifice.id,
        shares: widget.choice.shares,
        intention: _self ? CharityIntention.self : CharityIntention.onBehalf,
        onBehalfOf: _self ? null : _name.text.trim(),
        paymentMethod: method,
        idempotencyKey: _key,
        locale: Localizations.localeOf(context).languageCode,
      );
      _key = newIdempotencyKey();
      var c = r.contribution;
      if (r.action case final action? when mounted) {
        // The hosted page says nothing of the outcome: the contribution's status does (never trust the redirect).
        await ref.read(paymentGatewayProvider).startPayment(context, action);
        c = await _settled(repo, c);
      }
      ref
        ..invalidate(openSacrificesProvider)
        ..invalidate(myContributionsProvider)
        ..invalidate(walletBalanceProvider);
      if (!mounted) return;
      switch (c.status) {
        case ContributionStatus.paid:
          context.go(Routes.charityDone, extra: c);
        case ContributionStatus.failed:
          showJToast(context, message: l10n.charityPayFailed, kind: JToastKind.error);
        case ContributionStatus.pendingPayment:
          // Still confirming after the wait: «صدقاتي» shows it as awaiting payment until the server settles it.
          context.go(Routes.myCharity);
      }
    } on Object catch (e) {
      if (!mounted) return;
      final code = ApiError.from(e).code;
      if (code != ApiError.network && code != ApiError.unknown) _key = newIdempotencyKey();
      final full = code == 'CHARITY_SHARES_UNAVAILABLE';
      final wallet = method == PaymentMethodCode.wallet;
      final short = wallet && code == 'WALLET_INSUFFICIENT';
      // The wallet flag turned off meanwhile (422, details.method «wallet»).
      final off = wallet && code == PaymentError.methodNotAvailable;
      showJToast(
        context,
        message: full
            ? l10n.charitySharesGone
            : short
            ? l10n.charityWalletShort
            : off
            ? l10n.charityWalletOff
            : l10n.charityPayFailed,
        kind: JToastKind.error,
      );
      if (full) ref.invalidate(openSacrificesProvider);
      // The fresh balance (or flag) turns the wallet row off; the customer picks another method.
      if (short) ref.invalidate(walletBalanceProvider);
      if (off) {
        ref
          ..invalidate(clientSettingsJsonProvider)
          ..invalidate(featureFlagsProvider);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  /// Reads the contribution until its payment is paid or failed, for about a minute; still pending otherwise.
  Future<Contribution> _settled(CharityRepository repo, Contribution started) async {
    var c = started;
    for (var i = 0; i < 30 && c.status == ContributionStatus.pendingPayment && mounted; i++) {
      if (i > 0) await Future<void>.delayed(CharityIntentionScreen.pollEvery);
      try {
        c = await repo.contribution(c.id);
      } on Object {
        // It exists and may be paid: never offer to pay again from here; «صدقاتي» shows how it ends.
        return started;
      }
    }
    return c;
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final c = widget.choice;
    final short = !_self && _name.text.trim().length == 1;
    // The order picker's data, kept to what a contribution takes: the gateway's methods (no cash), and the wallet
    // judged against this contribution (the list's is against the cart). Wallet only, never a part of it.
    final balance = ref.watch(featureOnProvider(Feature.wallet)) ? ref.watch(walletBalanceProvider).value : null;
    final methods = ref
        .watch(paymentMethodsProvider(null))
        .whenData(
          (m) => PaymentMethods(
            options: [
              for (final o in m.options)
                if (PaymentMethodCode.gateway.contains(o.method)) o,
              if (balance != null)
                PaymentMethodOption(
                  method: PaymentMethodCode.wallet,
                  available: balance >= c.total,
                  reason: balance >= c.total ? null : PaymentMethodReason.walletInsufficient,
                ),
            ],
          ),
        );
    final chosen = chosenMethod(methods.value?.options ?? const [], _method);
    return _scaffold(
      context,
      l10n.charityIntentionTitle,
      ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          Text(l10n.charityForWhom, style: JText.h2),
          const SizedBox(height: JSpace.s12),
          Wrap(
            spacing: JSpace.s8,
            runSpacing: JSpace.s8,
            children: [
              for (final f in _For.values)
                JChip(
                  label: switch (f) {
                    _For.parents => l10n.charityForParents,
                    _For.deceased => l10n.charityForDeceased,
                    _For.gift => l10n.charityForGift,
                    _For.self => l10n.charityForSelf,
                  },
                  selected: _for == f,
                  onTap: _busy ? null : () => setState(() => _for = f),
                ),
            ],
          ),
          if (!_self) ...[
            const SizedBox(height: JSpace.s16),
            Text(l10n.charityNameLabel, style: JText.bodyM.copyWith(color: JColors.ink2)),
            const SizedBox(height: JSpace.s8),
            JTextField(
              controller: _name,
              enabled: !_busy,
              errorText: short ? l10n.charityNameShort : null,
              inputFormatters: [LengthLimitingTextInputFormatter(100)],
            ),
          ],
          const SizedBox(height: JSpace.s16),
          CartCard(
            gap: JSpace.s8,
            padding: JSpace.s16,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text('${_batchLabel(l10n, c.sacrifice)} × ${c.shares}', style: JText.bodyM),
                  ),
                  Text(_price(l10n, c.total), style: JText.labelM),
                ],
              ),
              if (_pointsFor(ref) case final n when n > 0) ...[
                const Divider(height: 1, color: JColors.line),
                Row(
                  children: [
                    Expanded(
                      child: Text(l10n.charityPointsToEarn, style: JText.bodyM.copyWith(color: JColors.ink2)),
                    ),
                    Text(l10n.pointsPlusUnit(n), style: JText.labelM.copyWith(color: JColors.goldText)),
                  ],
                ),
              ],
            ],
          ),
          const SizedBox(height: JSpace.s12),
          PaymentMethodsCard(
            methods: methods,
            chosen: chosen,
            frozen: _busy,
            onChoose: (m) => setState(() => _method = m),
            onRetry: () => ref
              ..invalidate(paymentMethodsProvider(null))
              ..invalidate(walletBalanceProvider),
            notice: balance == null ? null : l10n.charityWalletBalance(formatHalalas(balance)),
          ),
        ],
      ),
      footer: JButton(
        label: l10n.charityPay(_price(l10n, c.total)),
        expand: true,
        loading: _busy,
        onPressed: _busy || !_named || chosen == null ? null : () => _pay(chosen.method),
      ),
    );
  }
}

/// «تمت المساهمة» (Figma 352-34022).
class CharityDoneScreen extends ConsumerWidget {
  const CharityDoneScreen({required this.contribution, super.key});

  final Contribution contribution;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final c = contribution;
    Widget row(String label, String value) => Row(
      children: [
        Text(label, style: JText.bodyM.copyWith(color: JColors.ink2)),
        const SizedBox(width: JSpace.s12),
        Expanded(
          child: Text(value, style: JText.labelM, textAlign: TextAlign.end),
        ),
      ],
    );
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) => didPop ? null : context.go(Routes.home),
      child: _scaffold(
        context,
        '',
        onBack: () => context.go(Routes.home),
        ListView(
          padding: const EdgeInsets.all(JSpace.s16),
          children: [
            Center(
              child: Container(
                width: 88,
                height: 88,
                alignment: Alignment.center,
                decoration: const BoxDecoration(color: JColors.goldBg, shape: BoxShape.circle),
                child: const Icon(JIcons.checkCircleFill, size: 44, color: JColors.goldText),
              ),
            ),
            const SizedBox(height: JSpace.s16),
            Text(l10n.charityDoneTitle, style: JText.h1, textAlign: TextAlign.center),
            const SizedBox(height: JSpace.s8),
            Text(
              l10n.charityDoneBody(charityAnimalLabel(l10n, c.sacrifice.animal), c.sacrifice.number),
              style: JText.bodyM.copyWith(color: JColors.ink2),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: JSpace.s16),
            CartCard(
              gap: JSpace.s12,
              padding: JSpace.s16,
              children: [
                row(l10n.charityFor, c.onBehalfOf ?? l10n.charityForSelf),
                const Divider(height: 1, color: JColors.line),
                row(l10n.charityShareCount, l10n.charityShares(c.shares)),
                const Divider(height: 1, color: JColors.line),
                row(l10n.charityAmount, _price(l10n, c.amountHalalas)),
              ],
            ),
            if (_pointsFor(ref) case final n when n > 0) ...[
              const SizedBox(height: JSpace.s12),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(JIcons.pawPrint, size: 18, color: JColors.goldText),
                  const SizedBox(width: JSpace.s8),
                  Text(l10n.charityEarned(n), style: JText.labelM.copyWith(color: JColors.goldText)),
                ],
              ),
            ],
          ],
        ),
        footer: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            JButton(label: l10n.charityMine, expand: true, onPressed: () => context.go(Routes.myCharity)),
            const SizedBox(height: JSpace.s8),
            JButton(
              label: l10n.charityBackHome,
              variant: JButtonVariant.ghost,
              expand: true,
              onPressed: () => context.go(Routes.home),
            ),
          ],
        ),
      ),
    );
  }
}

/// «صدقاتي والتوثيق» (Figma 352-34115; loading 352-40044, empty 352-40142, error 352-40218).
class MyCharityScreen extends ConsumerWidget {
  const MyCharityScreen({this.sacrificeId, super.key});

  /// From a `charity_executed` notification: scroll to this batch's contribution.
  final String? sacrificeId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final mine = ref.watch(myContributionsProvider);
    final open = ref.read(urlLauncherProvider);
    final Widget body;
    if (mine.hasError && !mine.hasValue) {
      body = _error(l10n, mine.error!, () => ref.invalidate(myContributionsProvider));
    } else if (mine.value case final items?) {
      final paid = items.where((c) => c.status == ContributionStatus.paid);
      body = items.isEmpty
          ? Center(
              child: JEmptyState(
                kind: JEmptyStateKind.orders,
                title: l10n.charityMineEmpty,
                body: l10n.charityMineEmptyBody,
                actionLabel: l10n.charityTitle,
                onAction: () => context.push(Routes.charity),
              ),
            )
          : RefreshIndicator(
              onRefresh: () => ref.refresh(myContributionsProvider.future),
              child: ListView(
                padding: const EdgeInsets.all(JSpace.s16),
                physics: const AlwaysScrollableScrollPhysics(),
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: _Stat(value: '${paid.length}', label: l10n.charityMineCount),
                      ),
                      const SizedBox(width: JSpace.s8),
                      Expanded(
                        child: _Stat(
                          value: formatHalalas(paid.fold(0, (s, c) => s + c.amountHalalas)),
                          label: l10n.charityCurrency,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: JSpace.s12),
                  for (final (i, c) in items.indexed) ...[
                    _ContributionCard(
                      contribution: c,
                      lang: lang,
                      open: open,
                      focused:
                          c.sacrifice.id == sacrificeId && items.indexWhere((x) => x.sacrifice.id == sacrificeId) == i,
                    ),
                    const SizedBox(height: JSpace.s12),
                  ],
                ],
              ),
            );
    } else {
      body = _loading();
    }
    return _scaffold(context, l10n.charityMineTitle, body);
  }
}

class _ContributionCard extends StatefulWidget {
  const _ContributionCard({required this.contribution, required this.lang, required this.open, this.focused = false});

  final Contribution contribution;
  final String lang;
  final Future<bool> Function(Uri) open;
  final bool focused;

  @override
  State<_ContributionCard> createState() => _ContributionCardState();
}

class _ContributionCardState extends State<_ContributionCard> {
  @override
  void initState() {
    super.initState();
    if (widget.focused) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) unawaited(Scrollable.ensureVisible(context, duration: const Duration(milliseconds: 300)));
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final _ContributionCard(:contribution, :lang, :open) = widget;
    final c = contribution;
    final s = c.sacrifice;
    final paid = c.status == ContributionStatus.paid;
    final executed = s.status == SacrificeStatus.executed;
    Widget note(IconData icon, Color color, String text) => Row(
      children: [
        Icon(icon, size: 16, color: color),
        const SizedBox(width: JSpace.s4),
        Expanded(
          child: Text(text, style: JText.bodyM.copyWith(color: JColors.ink2)),
        ),
      ],
    );
    return CartCard(
      gap: JSpace.s8,
      padding: JSpace.s16,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                l10n.charityNameBatch(charityAnimalLabel(l10n, s.animal), s.number),
                style: JText.h3,
              ),
            ),
            switch (c.status) {
              ContributionStatus.pendingPayment => JBadge(label: l10n.charityAwaitingPayment, type: JBadgeType.warning),
              ContributionStatus.failed => JBadge(label: l10n.charityPaymentFailed, type: JBadgeType.danger),
              ContributionStatus.paid when executed => JBadge(
                label: l10n.charitySlaughtered,
                type: JBadgeType.success,
              ),
              ContributionStatus.paid => JBadge(label: l10n.charityAwaiting, type: JBadgeType.warning),
            },
          ],
        ),
        Text(
          [
            l10n.charityShares(c.shares),
            if (c.onBehalfOf case final who?) l10n.charityOnBehalf(who),
            _price(l10n, c.amountHalalas),
          ].join(' · '),
          style: JText.bodyM.copyWith(color: JColors.ink2),
        ),
        if (paid && !executed)
          note(
            JIcons.clock,
            JColors.ink2,
            s.status == SacrificeStatus.open && s.remainingShares > 0
                ? l10n.charityWaitingShares(s.remainingShares)
                : l10n.charityWaitingSlaughter,
          ),
        if (paid && executed) ...[
          // One tile like Figma 352-34115: the video with the first photo as its poster, or that photo; the rest of
          // the proof as small thumbnails under it.
          if (_proofTile(s.proof) case (final main, final poster)) ...[
            Semantics(
              button: true,
              image: !main.isVideo,
              label: main.isVideo ? l10n.charityWatch : l10n.charityProofPhoto,
              child: GestureDetector(
                onTap: () => open(Uri.parse(main.url)),
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    _photo(poster, double.infinity, 150, radius: JRadius.md),
                    if (main.isVideo)
                      Container(
                        width: 52,
                        height: 52,
                        decoration: const BoxDecoration(color: JColors.paper, shape: BoxShape.circle),
                        child: const Icon(Icons.play_arrow_rounded, size: 30, color: JColors.ember),
                      ),
                  ],
                ),
              ),
            ),
            if (s.proof.where((p) => p != main && p.url != poster).toList() case final rest when rest.isNotEmpty)
              Wrap(
                spacing: JSpace.s8,
                runSpacing: JSpace.s8,
                children: [
                  for (final p in rest)
                    Semantics(
                      button: true,
                      label: p.isVideo ? l10n.charityWatch : l10n.charityProofPhoto,
                      child: GestureDetector(
                        onTap: () => open(Uri.parse(p.url)),
                        child: p.isVideo
                            ? Container(
                                width: 56,
                                height: 56,
                                decoration: BoxDecoration(
                                  color: JColors.sand,
                                  borderRadius: BorderRadius.circular(JRadius.sm),
                                ),
                                child: const Icon(Icons.play_arrow_rounded, color: JColors.ember),
                              )
                            : _photo(p.url, 56, 56),
                      ),
                    ),
                ],
              ),
          ],
          // The admin's slaughter day when given, otherwise the day it was marked executed (Riyadh).
          if (DateTime.tryParse(s.slaughteredOn ?? '') ?? s.executedAt?.toUtc().add(const Duration(hours: 3))
              case final day?)
            note(JIcons.check, JColors.success, l10n.charitySlaughteredOn(DateFormat('d MMMM', lang).format(day))),
          if (s.distributionArea case final area?)
            note(JIcons.mapPin, JColors.ink2, l10n.charityDistributedIn(area.of(lang))),
          if (s.familiesServed case final n? when n > 0)
            note(JIcons.usersThree, JColors.ink2, l10n.charityFamiliesServed(n)),
        ],
      ],
    );
  }
}

/// The main proof tile: the first video with the first photo as its poster, or the first photo alone.
(CharityProof, String?)? _proofTile(List<CharityProof> proof) {
  final video = proof.where((p) => p.isVideo).firstOrNull;
  final photo = proof.where((p) => !p.isVideo).firstOrNull;
  if (video != null) return (video, photo?.url);
  if (photo != null) return (photo, photo.url);
  return null;
}
