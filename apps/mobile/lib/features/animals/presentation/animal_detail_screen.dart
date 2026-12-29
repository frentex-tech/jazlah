import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/addresses/presentation/address_providers.dart';
import 'package:jazlah/features/animals/data/animals_repository.dart';
import 'package:jazlah/features/animals/domain/animal.dart';
import 'package:jazlah/features/animals/presentation/animals_providers.dart';
import 'package:jazlah/features/animals/presentation/animals_widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart' show CartCard;
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart' show OrderStatus;
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart';
import 'package:jazlah/features/occasions/presentation/occasion_detail_widgets.dart' show occasionDayText;
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';
import 'package:jazlah/features/orders/presentation/order_widgets.dart' show orderTimestamp;
import 'package:jazlah/features/payment/data/payment_gateway.dart' show GatewayResult;
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';
import 'package:jazlah/features/payment/presentation/payment_widgets.dart';
import 'package:jazlah/features/product/domain/product.dart' show Fulfilment;
import 'package:jazlah/features/wallet/presentation/wallet_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «تفاصيل الحيوان» (Figma 131-73744 deposit due, 131-73817 deposit paid, 131-73884 scheduled, 131-73951 loading,
/// 131-73990 error). The buttons come from `allowedActions`; the animal is read again after each one, refused or not.
class AnimalDetailScreen extends ConsumerStatefulWidget {
  const AnimalDetailScreen({required this.id, super.key});

  final String id;

  /// How often the animal is read after the hosted page, until the payment ends.
  static const pollEvery = Duration(seconds: 2);

  @override
  ConsumerState<AnimalDetailScreen> createState() => _AnimalDetailScreenState();
}

class _AnimalDetailScreenState extends ConsumerState<AnimalDetailScreen> {
  /// The action running now: its button spins, the others are disabled.
  AnimalAction? _busy;

  /// The last action's answer, shown only while the read after it fails.
  Animal? _answer;
  String? _date;

  /// The deposit attempt's key, kept only for a retry whose answer may have been lost, with the same method. Once the
  /// payment page was shown, the next tap gets a new key (as the occasion's parts).
  String? _payKey;
  String? _payMethod;

  /// Back in the app: a fresh read (the photo's link also lives 15 minutes only), unless an action is running.
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onResume: () {
        if (_busy == null) ref.invalidate(animalProvider(widget.id));
      },
    );
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    super.dispose();
  }

  /// Runs [call], then keeps the button busy until the animal is read again, so its old state never comes back. When
  /// that read fails, the action's own answer is shown.
  Future<void> _act(AnimalAction a, Future<Animal> Function(AnimalsRepository repo) call) async {
    if (_busy != null) return;
    setState(() => _busy = a);
    final container = ProviderScope.containerOf(context, listen: false);
    Animal? answer;
    try {
      answer = await call(ref.read(animalsRepositoryProvider));
    } on Object catch (e) {
      if (mounted) showJToast(context, message: errorText(context, e), kind: JToastKind.error);
    }
    container
      ..invalidate(animalProvider(widget.id))
      ..invalidate(animalsListProvider);
    if (!mounted) return;
    await quietly(ref.read(animalProvider(widget.id).future));
    if (!mounted) return;
    setState(() {
      _busy = null;
      _answer = answer;
    });
  }

  /// Opens a page that can change this animal (its schedule, order or occasion) and reads it again on return.
  Future<void> _open(String location) async {
    await context.push(location);
    if (!mounted) return;
    ref
      ..invalidate(animalProvider(widget.id))
      ..invalidate(animalsListProvider)
      ..invalidate(animalDaysProvider);
  }

  Future<void> _pay(Animal a) async {
    final l10n = AppLocalizations.of(context);
    final method = await showJBottomSheet<String>(
      context,
      title: l10n.animalPayDepositShort,
      builder: (_) => _DepositSheet(animal: a, initial: _payMethod),
    );
    if (method == null || !mounted) return;
    final container = ProviderScope.containerOf(context, listen: false);
    await _act(AnimalAction.payDeposit, (repo) async {
      if (_payKey == null || _payMethod != method) _payKey = newIdempotencyKey();
      _payMethod = method;
      try {
        final r = await repo.payDeposit(
          widget.id,
          method: method,
          idempotencyKey: _payKey!,
          locale: Localizations.localeOf(context).languageCode,
        );
        _payKey = null;
        if (method == PaymentMethodCode.wallet) container.invalidate(walletBalanceProvider);
        if (r.next case final next? when mounted) {
          // The page says nothing of the outcome: the re-read animal does. Closed without paying: one read.
          final result = await ref.read(paymentGatewayProvider).startPayment(context, next);
          final after = await _settled(repo, r.animal, reads: result == GatewayResult.cancelled ? 1 : 30);
          if (mounted && after.status == AnimalStatus.reserved && !after.paymentPending) {
            showJToast(context, message: l10n.payNotCompleted, kind: JToastKind.error);
          }
          return after;
        }
        // Still unpaid with no page to open: the provider's session failed.
        if (mounted && r.animal.status == AnimalStatus.reserved) {
          showJToast(context, message: l10n.payNoPage, kind: JToastKind.error);
        }
        return r.animal;
      } on Object catch (e) {
        final code = ApiError.from(e).code;
        if (code != ApiError.network && code != ApiError.unknown) _payKey = null;
        rethrow;
      }
    });
  }

  /// Reads the animal until its payment ends, up to [reads] times 2 s apart; the last read otherwise.
  Future<Animal> _settled(AnimalsRepository repo, Animal started, {required int reads}) async {
    var a = started;
    for (var i = 0; i < reads && a.paymentPending && mounted; i++) {
      if (i > 0) await Future<void>.delayed(AnimalDetailScreen.pollEvery);
      try {
        a = await repo.get(widget.id);
      } on Object {
        return a; // still pending as far as we know: the screen's re-read shows how it ends
      }
    }
    return a;
  }

  Future<void> _cancel(Animal a) async {
    final l10n = AppLocalizations.of(context);
    final sure = await showJDialog(
      context,
      title: l10n.animalCancelTitle,
      body: a.depositPaidAt != null ? l10n.animalCancelPaidBody : l10n.animalCancelBody,
      confirmLabel: l10n.animalCancel,
      cancelLabel: l10n.occKeep,
      type: JDialogType.destructive,
    );
    if (sure != true || !mounted) return;
    await _act(AnimalAction.cancel, (repo) => repo.cancel(widget.id));
  }

  Future<void> _link() async {
    final requestId = await showJBottomSheet<String>(
      context,
      title: AppLocalizations.of(context).animalLinkOccasion,
      builder: (_) => const _LinkSheet(),
    );
    if (requestId == null || !mounted) return;
    final container = ProviderScope.containerOf(context, listen: false);
    await _act(AnimalAction.linkOccasion, (repo) async {
      final linked = await repo.linkOccasion(widget.id, requestId);
      container
        ..invalidate(occasionDetailProvider(requestId))
        ..invalidate(occasionsListProvider);
      return linked;
    });
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(animalProvider(widget.id));
    final a = async.hasError ? _answer ?? async.value : async.value;
    void retry() => ref.invalidate(animalProvider(widget.id));

    if (a == null) {
      if (async.isLoading) {
        return AnimalPage(
          title: l10n.animalDetailTitle,
          onBack: () => popOrHome(context),
          button: JButton(label: l10n.animalPayDepositShort, expand: true, onPressed: null),
          children: const [JSkeletonRow(), JSkeletonRow(), JSkeletonRow()],
        );
      }
      final e = ApiError.from(async.error!);
      final refused = e.isNotImplemented || e.code == 'FEATURE_DISABLED';
      final gone = e.code == 'NOT_FOUND';
      return AnimalPage(
        title: l10n.animalDetailTitle,
        onBack: () => popOrHome(context),
        button: refused
            ? null
            : gone
            ? JButton(label: l10n.back, expand: true, onPressed: () => popOrHome(context))
            : JButton(label: l10n.retry, expand: true, onPressed: retry),
        children: [
          if (refused)
            CatalogErrorPanel(error: e, title: l10n.animalLoadError, body: l10n.animalCheckConnection, onRetry: retry)
          else
            AnimalBanner.error(
              title: l10n.animalLoadError,
              body: gone ? errorText(context, e) : l10n.animalCheckConnection,
            ),
        ],
      );
    }

    // The strip: the days open to this customer before scheduling, the order's day after it.
    final asksDays = a.actions.contains(AnimalAction.payDeposit) || a.actions.contains(AnimalAction.schedule);
    final daysAsync = asksDays ? _days() : null;
    final order = a.order;
    final days =
        daysAsync?.value ??
        [
          if (a.status == AnimalStatus.scheduled && order != null)
            CheckoutDay(date: order.fulfilmentDate, available: true),
        ];
    final date =
        days.where((d) => d.date == _date && d.available).firstOrNull?.date ??
        days.where((d) => d.available).firstOrNull?.date;
    final busy = _busy != null;

    return PopScope(
      canPop: _busy != AnimalAction.payDeposit, // leaving mid-request would hide the payment it opens
      child: AnimalPage(
        title: l10n.animalDetailTitle,
        onBack: _busy == AnimalAction.payDeposit ? null : () => popOrHome(context),
        onRefresh: () => quietly(ref.refresh(animalProvider(widget.id).future)),
        button: _button(l10n, a, date),
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(JRadius.md),
            child: SizedBox(height: 168, child: CatalogImage(a.imageUrl)),
          ),
          _FactsCard(animal: a),
          if (days.isNotEmpty || (daysAsync != null && daysAsync.value == null)) ...[
            Text(l10n.animalSlaughterDay, style: JText.labelM),
            if (daysAsync != null && daysAsync.hasError && !daysAsync.isLoading && days.isEmpty)
              DaysError(error: daysAsync.error!, onRetry: () => ref.invalidate(animalDaysProvider))
            else if (days.isEmpty)
              const DaysSkeleton()
            else
              DayStrip(
                days: days,
                selected: date,
                locked: !a.actions.contains(AnimalAction.schedule) && order == null,
                checkIcon: false,
                onTap: (d) {
                  final day = days.firstWhere((x) => x.date == d);
                  if (day.available) {
                    setState(() => _date = d);
                  } else {
                    showJToast(context, message: dayReasonText(l10n, day.reason));
                  }
                },
              ),
          ],
          ?_banner(l10n, a),
          for (final (label, f, action) in _more(l10n, a))
            JButton(
              label: label,
              expand: true,
              variant: action == AnimalAction.cancel ? JButtonVariant.ghost : JButtonVariant.secondary,
              loading: action != null && _busy == action,
              onPressed: busy ? null : f,
            ),
        ],
      ),
    );
  }

  /// Delivery to the default covered address, or pickup without one; the schedule screen lets the customer change it.
  AsyncValue<List<CheckoutDay>> _days() {
    final addresses = ref.watch(addressesProvider);
    if (!addresses.hasValue && addresses.isLoading) return const AsyncLoading();
    final covered = addresses.value?.where((x) => x.covered) ?? const [];
    final to = covered.where((x) => x.isDefault).firstOrNull ?? covered.firstOrNull;
    return ref.watch(
      animalDaysProvider((
        id: widget.id,
        method: to == null ? Fulfilment.pickup : Fulfilment.delivery,
        addressId: to?.id,
      )),
    );
  }

  Widget? _button(AppLocalizations l10n, Animal a, String? date) {
    final order = a.order;
    if (a.actions.contains(AnimalAction.payDeposit)) {
      return JButton(
        label: l10n.animalPayDeposit(formatHalalas(a.deposit)),
        expand: true,
        loading: _busy == AnimalAction.payDeposit,
        onPressed: _busy == null ? () => unawaited(_pay(a)) : null,
      );
    }
    if (a.actions.contains(AnimalAction.schedule)) {
      return JButton(
        label: l10n.animalConfirmDay,
        expand: true,
        onPressed: _busy == null
            ? () => unawaited(_open(Routes.animalSchedule(Uri.encodeComponent(widget.id), date: date)))
            : null,
      );
    }
    if (a.status != AnimalStatus.scheduled || order == null) return null;
    return order.status == OrderStatus.pendingPayment
        ? JButton(
            label: l10n.payContinue,
            expand: true,
            onPressed: () => context.go(Routes.payment(Uri.encodeComponent(order.id))),
          )
        : JButton(label: l10n.animalDayConfirmed, expand: true, onPressed: null);
  }

  Widget? _banner(AppLocalizations l10n, Animal a) {
    final order = a.order;
    AnimalBanner warn(String title, String? body) => AnimalBanner(
      icon: JIcons.warningFill,
      iconColor: JColors.warning,
      background: JColors.warningBg,
      title: title,
      body: body,
    );
    AnimalBanner info(String title, String? body) => AnimalBanner(
      icon: JIcons.infoFill,
      iconColor: JColors.info,
      background: JColors.sand,
      title: title,
      body: body,
    );
    AnimalBanner done(String title, String? body) => AnimalBanner(
      icon: JIcons.checkCircleFill,
      iconColor: JColors.success,
      background: JColors.sand,
      title: title,
      body: body,
    );
    return switch (a.status) {
      AnimalStatus.reserved when a.paymentPending => info(l10n.animalPendingTitle, l10n.animalPendingBody),
      AnimalStatus.reserved => warn(
        l10n.animalPayFirstTitle,
        a.depositDueAt == null ? null : l10n.animalPayFirstBody(_moment(l10n, a.depositDueAt!)),
      ),
      AnimalStatus.depositPaid => info(l10n.animalPickDayTitle, l10n.animalPickDayBody),
      AnimalStatus.scheduled when order?.status == OrderStatus.pendingPayment => warn(
        l10n.animalUnpaidTitle,
        order!.expiresAt == null ? null : l10n.animalUnpaidBody(_moment(l10n, order.expiresAt!)),
      ),
      AnimalStatus.scheduled when order != null => done(
        l10n.animalScheduledTitle(occasionDayText(context, order.fulfilmentDate)),
        l10n.animalOrderNumber(order.number),
      ),
      AnimalStatus.linkedOccasion => done(l10n.animalStatusLinked, l10n.animalLinkedBody),
      AnimalStatus.slaughtered => done(
        l10n.animalStatusSlaughtered,
        order == null ? null : l10n.animalOrderNumber(order.number),
      ),
      AnimalStatus.cancelled => warn(
        switch (a.cancelReason) {
          'deposit_expired' => l10n.animalCancelledExpired,
          'customer_cancelled' => l10n.animalCancelledCustomer,
          'vendor_cancelled' => l10n.animalCancelledVendor,
          _ => l10n.animalStatusCancelled,
        },
        [
          ?a.cancelNote,
          ?switch (a.refundStatus) {
            'pending' => l10n.animalRefundPending,
            'refunded' => l10n.animalRefunded,
            _ => null,
          },
        ].join('\n').nullIfEmpty,
      ),
      AnimalStatus.scheduled || AnimalStatus.unknown => info(l10n.animalStatusUnknown, null),
    };
  }

  /// What Figma has no place for: the order, the occasion, linking and cancelling, under the banner.
  List<(String, VoidCallback, AnimalAction?)> _more(AppLocalizations l10n, Animal a) => [
    if (a.order case final o? when o.status != OrderStatus.pendingPayment)
      (l10n.occTrackOrder, () => unawaited(_open(Routes.order(Uri.encodeComponent(o.id)))), null),
    if (ref.watch(featureOnProvider(Feature.occasions))) ...[
      if (a.occasionRequestId case final id?)
        (l10n.animalViewOccasion, () => unawaited(_open(Routes.occasion(Uri.encodeComponent(id)))), null),
      if (a.actions.contains(AnimalAction.linkOccasion))
        (l10n.animalLinkOccasion, () => unawaited(_link()), AnimalAction.linkOccasion),
    ],
    if (a.actions.contains(AnimalAction.cancel)) (l10n.animalCancel, () => unawaited(_cancel(a)), AnimalAction.cancel),
  ];
}

/// The time on one line: its «م» never wraps alone.
String _moment(AppLocalizations l10n, DateTime at) => orderTimestamp(l10n, at).replaceAll(' ', '\u00a0');

extension on String {
  String? get nullIfEmpty => isEmpty ? null : this;
}

class _FactsCard extends StatelessWidget {
  const _FactsCard({required this.animal});

  final Animal animal;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final a = animal;
    String money(int halalas) => l10n.productPrice(formatHalalas(halalas));
    // The value drops under a label that leaves it no room (large text).
    Widget row(String label, String value) => Wrap(
      alignment: WrapAlignment.spaceBetween,
      spacing: JSpace.s8,
      children: [
        Text(label, style: JText.bodyM.copyWith(color: JColors.ink2)),
        Text(value, style: JText.bodyM),
      ],
    );
    return CartCard(
      gap: JSpace.s12,
      padding: JSpace.s16,
      children: [
        Text(animalTitle(context, a), style: JText.h3),
        if (a.weightKg case final kg?) row(l10n.animalWeight, animalWeight(l10n, kg)),
        if (a.ageMonths case final m?) row(l10n.animalAgeLabel, l10n.animalAge(m)),
        row(l10n.animalPrice, money(a.agreedPrice)),
        if (a.deposit > 0)
          row(
            l10n.animalDeposit,
            a.depositPaidAt != null
                ? l10n.animalDepositPaid(money(a.deposit))
                : a.status == AnimalStatus.reserved
                ? l10n.animalDepositDue(money(a.deposit))
                : money(a.deposit),
          ),
        if (a.credit > 0) row(l10n.animalVisitCredit, money(-a.credit)),
        if (a.status == AnimalStatus.depositPaid) row(l10n.animalRemaining, money(a.remaining)),
      ],
    );
  }
}

/// How to pay the deposit; pops the method.
class _DepositSheet extends StatefulWidget {
  const _DepositSheet({required this.animal, required this.initial});

  final Animal animal;
  final String? initial;

  @override
  State<_DepositSheet> createState() => _DepositSheetState();
}

class _DepositSheetState extends State<_DepositSheet> {
  late String? _method = widget.initial;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final methods = widget.animal.depositMethods ?? const PaymentMethods(options: []);
    final chosen = chosenMethod(methods.options, _method);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        PaymentMethodsCard(
          methods: AsyncData(methods),
          chosen: chosen,
          frozen: false,
          onChoose: (m) => setState(() => _method = m),
          onRetry: () {},
        ),
        const SizedBox(height: JSpace.s16),
        JButton(
          label: l10n.animalPayDeposit(formatHalalas(widget.animal.deposit)),
          expand: true,
          onPressed: chosen == null ? null : () => Navigator.of(context).pop(chosen.method),
        ),
      ],
    );
  }
}

/// The customer's requests that still wait for a price; pops the chosen request's id.
class _LinkSheet extends ConsumerStatefulWidget {
  const _LinkSheet();

  @override
  ConsumerState<_LinkSheet> createState() => _LinkSheetState();
}

class _LinkSheetState extends ConsumerState<_LinkSheet> {
  String? _id;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    final requests = ref.watch(linkableOccasionsProvider);
    final muted = JText.bodyM.copyWith(color: JColors.ink2);
    final items = requests.value;
    if (items == null && requests.hasError && !requests.isLoading) {
      return CheckoutErrorCard(
        title: l10n.occListError,
        body: errorText(context, requests.error!),
        onRetry: () => ref.invalidate(linkableOccasionsProvider),
      );
    }
    if (items == null) return const JSkeletonRow();
    if (items.isEmpty) {
      return Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(l10n.animalLinkEmpty, style: muted),
          const SizedBox(height: JSpace.s16),
          JButton(
            label: l10n.occNewRequest,
            expand: true,
            variant: JButtonVariant.secondary,
            onPressed: () {
              final router = GoRouter.of(context);
              Navigator.of(context).pop();
              unawaited(router.push(Routes.occasionNew));
            },
          ),
        ],
      );
    }
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(l10n.animalLinkBody, style: muted),
        const SizedBox(height: JSpace.s8),
        ConstrainedBox(
          constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.4),
          child: ListView(
            shrinkWrap: true,
            children: [
              for (final o in items)
                JRadio(
                  checked: o.id == _id,
                  label: '${o.type.name.of(lang)} · ${occasionDayText(context, o.eventDate)}',
                  onTap: () => setState(() => _id = o.id),
                ),
            ],
          ),
        ),
        const SizedBox(height: JSpace.s16),
        JButton(
          label: l10n.animalLinkConfirm,
          expand: true,
          onPressed: _id == null ? null : () => Navigator.of(context).pop(_id),
        ),
      ],
    );
  }
}
