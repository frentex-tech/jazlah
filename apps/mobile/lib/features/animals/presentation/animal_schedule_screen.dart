import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/addresses/presentation/address_providers.dart';
import 'package:jazlah/features/addresses/presentation/addresses_screen.dart';
import 'package:jazlah/features/animals/domain/animal.dart';
import 'package:jazlah/features/animals/presentation/animals_providers.dart';
import 'package:jazlah/features/animals/presentation/animals_widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart' show CartCard, CartTotals;
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart';
import 'package:jazlah/features/checkout/presentation/review_screen.dart' show placedArgs;
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_widgets.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Where the slaughter day becomes an order (animals.md §4.3): how it is received, the day, cut, packaging, then the
/// remaining amount and how to pay it. No Figma frame: built from the checkout's and the product's parts
/// (not-built-yet.md).
class AnimalScheduleScreen extends ConsumerStatefulWidget {
  const AnimalScheduleScreen({required this.id, super.key, this.date});

  final String id;

  /// The day picked on the animal's page.
  final String? date;

  @override
  ConsumerState<AnimalScheduleScreen> createState() => _AnimalScheduleScreenState();
}

class _AnimalScheduleScreenState extends ConsumerState<AnimalScheduleScreen> {
  final _notes = TextEditingController();
  Fulfilment? _method;
  String? _addressId;
  late String? _date = widget.date;
  String? _cutId;
  String? _packaging;
  final _exclusions = <String>{};
  String? _pay;
  bool _useWallet = false;
  bool _placing = false;

  /// The key of the last body sent: the same body (a retry whose answer was lost) replays it, a changed one is new.
  late String _key;
  (AnimalSchedule, String, int)? _sent;

  @override
  void dispose() {
    _notes.dispose();
    super.dispose();
  }

  Future<void> _place(AnimalSchedule choice, PaymentMethodOption method, int wallet, PaymentMethods methods) async {
    if (_placing) return;
    final body = (choice, method.method, wallet);
    if (_sent != body) {
      _sent = body;
      _key = newIdempotencyKey();
    }
    setState(() => _placing = true);
    try {
      final placed = await ref
          .read(animalsRepositoryProvider)
          .schedule(
            widget.id,
            choice,
            paymentMethod: method.method,
            walletAmount: wallet,
            idempotencyKey: _key,
            locale: Localizations.localeOf(context).languageCode,
          );
      if (!mounted) return;
      // As the review step: unpaid goes to the payment step, never the placed screen.
      if (placed.nextAction != null || placed.order.status == OrderStatus.pendingPayment) {
        context.go(Routes.payment(placed.order.id), extra: placed);
      } else {
        context.go(Routes.orderPlaced, extra: placedArgs(placed.order, methods.options));
      }
    } on Object catch (e) {
      if (!mounted) return;
      setState(() => _placing = false);
      showJToast(context, message: errorText(context, e), kind: JToastKind.error);
      _refused(ApiError.from(e).code);
    }
  }

  /// Whatever the server refused may have changed under the screen: ask again.
  void _refused(String code) {
    // Kept only while the answer may have been lost.
    if (code != ApiError.network && code != ApiError.unknown) _sent = null;
    switch (code) {
      case AnimalError.statusConflict:
        popOrHome(context); // the animal's page reads itself again
      case FulfilmentError.addressNotCovered || 'NOT_FOUND': // the address or the animal is gone
        setState(() => _addressId = null);
        ref
          ..invalidate(addressesProvider)
          ..invalidate(animalProvider(widget.id))
          ..invalidate(animalOptionsProvider(widget.id));
      case FulfilmentError.dayFull || FulfilmentError.dayNotAvailable || FulfilmentError.notSupported:
        ref
          ..invalidate(animalDaysProvider)
          ..invalidate(animalQuoteProvider);
      case OrderError.profileIncomplete:
        unawaited(context.push(Routes.editProfile));
      case ApiError.network || ApiError.unknown:
        break;
      default:
        // The balance, a method, a cut or a price changed.
        setState(() => _useWallet = false);
        ref
          ..invalidate(animalOptionsProvider(widget.id))
          ..invalidate(animalQuoteProvider);
    }
  }

  Future<void> _addAddress(List<Address> before) async {
    final known = {for (final a in before) a.id};
    await addAddress(context, ref);
    if (!mounted) return;
    try {
      final added = (await ref.read(addressesProvider.future)).where((a) => a.covered && !known.contains(a.id));
      if (added.isNotEmpty && mounted) setState(() => _addressId = added.first.id);
    } on Object {
      // The addresses error card handles retry if the reload fails.
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final optionsAsync = ref.watch(animalOptionsProvider(widget.id));
    final o = optionsAsync.value;
    void back() => popOrHome(context);

    if (o == null) {
      if (optionsAsync.isLoading) {
        return AnimalPage(
          title: l10n.animalSlaughterDay,
          onBack: back,
          button: JButton(label: l10n.reviewConfirm, expand: true, onPressed: null),
          children: const [JSkeletonRow(), JSkeletonRow(), JSkeletonRow()],
        );
      }
      final conflict = ApiError.from(optionsAsync.error!).code == AnimalError.statusConflict;
      return AnimalPage(
        title: l10n.animalSlaughterDay,
        onBack: back,
        button: conflict
            ? JButton(label: l10n.back, expand: true, onPressed: back)
            : JButton(
                label: l10n.retry,
                expand: true,
                onPressed: () => ref.invalidate(animalOptionsProvider(widget.id)),
              ),
        children: [
          AnimalBanner.error(
            title: l10n.animalLoadError,
            body: conflict ? l10n.animalErrStatus : errorText(context, optionsAsync.error!),
          ),
        ],
      );
    }

    final method = o.methods.contains(_method) ? _method! : (o.methods.firstOrNull ?? Fulfilment.delivery);
    final delivery = method == Fulfilment.delivery;
    final addresses = ref.watch(addressesProvider);
    final covered = addresses.value?.where((a) => a.covered).toList() ?? const <Address>[];
    final addressId = !delivery
        ? null
        : (covered.where((a) => a.id == _addressId).firstOrNull ??
                  covered.where((a) => a.isDefault).firstOrNull ??
                  covered.firstOrNull)
              ?.id;
    final daysAsync = !delivery || addressId != null
        ? ref.watch(animalDaysProvider((id: widget.id, method: method, addressId: addressId)))
        : null;
    final days = daysAsync?.value ?? const <CheckoutDay>[];
    final day = days.where((d) => d.date == _date).firstOrNull ?? days.where((d) => d.available).firstOrNull;

    String? pick(List<ProductOption> from, String? picked, String? preset) =>
        (from.where((x) => x.id == picked).firstOrNull ??
                from.where((x) => x.id == preset).firstOrNull ??
                from.firstOrNull)
            ?.id;
    final cutId = pick(o.cuts, _cutId, o.defaultCutId);
    final packaging = pick(o.packagings, _packaging, o.defaultPackaging);
    AnimalSchedule choice({String notes = ''}) => AnimalSchedule(
      method: method,
      date: day!.date,
      addressId: addressId,
      cutId: cutId,
      packaging: packaging,
      exclusionIds: o.exclusions.map((e) => e.id).where(_exclusions.contains).toList()..sort(),
      notes: notes,
    );

    // The notes change no amount, so the quote is asked without them.
    final quoteAsync = day != null && day.available ? ref.watch(animalQuoteProvider((widget.id, choice()))) : null;
    final q = quoteAsync?.value;
    final tender = q?.methods.tender;
    final useWallet = _useWallet && q != null && tender != null && tender.walletAmount < q.total;
    final chosen = q == null
        ? null
        : chosenMethod(
            useWallet
                ? q.methods.options.where((m) => m.method != PaymentMethodCode.wallet).toList()
                : q.methods.options,
            _pay,
          );
    final ready = q != null && q.available && chosen != null && !(quoteAsync?.isLoading ?? true);

    return PopScope(
      canPop: !_placing, // leaving mid-request would hide the order it creates
      child: AnimalPage(
        title: l10n.animalSlaughterDay,
        onBack: _placing ? null : back,
        button: JButton(
          label: l10n.reviewConfirm,
          expand: true,
          loading: _placing,
          onPressed: ready
              ? () => _place(choice(notes: _notes.text.trim()), chosen, useWallet ? tender.walletAmount : 0, q.methods)
              : null,
        ),
        children: [
          // A request on its way freezes the choices it is sending.
          AbsorbPointer(
            absorbing: _placing,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: JSpace.s12,
              children: [
                if (o.methods.length > 1) MethodToggle(method: method, onChanged: (m) => setState(() => _method = m)),
                if (delivery)
                  ..._delivery(l10n, addresses, covered, addressId)
                else if (o.pickup case final p?) ...[
                  CheckoutTitleRow(title: l10n.checkoutPickupPlace),
                  PickupCard(pickup: p),
                ],
                if (daysAsync != null) ..._dayPicker(l10n, daysAsync, day, method),
                if (o.cuts.isNotEmpty) ...[
                  Text(l10n.productCut, style: JText.h3),
                  _Choices(options: o.cuts, selected: cutId, onTap: (id) => setState(() => _cutId = id)),
                ],
                if (o.packagings.isNotEmpty) ...[
                  Text(l10n.productPackaging, style: JText.h3),
                  _Choices(
                    options: o.packagings,
                    selected: packaging,
                    prices: true,
                    onTap: (id) => setState(() => _packaging = id),
                  ),
                ],
                if (o.exclusions.isNotEmpty) ...[
                  Text(l10n.productExclusions, style: JText.h3),
                  CartCard(
                    gap: JSpace.s4,
                    children: [
                      for (final e in o.exclusions)
                        JCheckbox(
                          checked: _exclusions.contains(e.id),
                          label: e.name.of(context.lang),
                          onChanged: (on) => setState(() => on ? _exclusions.add(e.id) : _exclusions.remove(e.id)),
                        ),
                    ],
                  ),
                ],
                JTextField(
                  controller: _notes,
                  label: l10n.productNotes,
                  placeholder: l10n.productNotesPlaceholder,
                  helperText: l10n.productNotesExample,
                  inputFormatters: [LengthLimitingTextInputFormatter(200)],
                ),
                if (quoteAsync != null) ..._totals(l10n, quoteAsync, delivery, chosen, useWallet),
              ],
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _delivery(
    AppLocalizations l10n,
    AsyncValue<List<Address>> addresses,
    List<Address> covered,
    String? selected,
  ) {
    final all = addresses.value;
    if (all == null && addresses.isLoading) return const [JSkeletonRow()];
    if (all == null) {
      return [
        CheckoutErrorCard(
          title: l10n.addrLoadError,
          body: l10n.addrLoadErrorBody,
          onRetry: () => ref.invalidate(addressesProvider),
        ),
      ];
    }
    if (covered.isEmpty) return [NoCoveredAddress(onAdd: () => _addAddress(all))];
    return [
      CheckoutTitleRow(
        title: l10n.checkoutDeliveryAddress,
        action: CheckoutLinkButton(icon: JIcons.plus, label: l10n.addrAddShort, onTap: () => _addAddress(all)),
      ),
      for (final a in all)
        CheckoutAddressCard(
          address: a,
          selected: a.id == selected,
          onTap: a.covered ? () => setState(() => _addressId = a.id) : null,
        ),
    ];
  }

  List<Widget> _dayPicker(
    AppLocalizations l10n,
    AsyncValue<List<CheckoutDay>> async,
    CheckoutDay? day,
    Fulfilment method,
  ) {
    final days = async.value;
    return [
      CheckoutTitleRow(
        title: l10n.animalSlaughterDay,
        action: days == null || days.isEmpty
            ? null
            : CheckoutLinkButton(
                icon: JIcons.calendarBlank,
                label: l10n.checkoutCalendar,
                onTap: () async {
                  final picked = await showJBottomSheet<String>(
                    context,
                    title: l10n.animalPickDayTitle,
                    builder: (_) => CalendarSheet(days: days, selected: day?.date),
                  );
                  if (picked != null && mounted) setState(() => _date = picked);
                },
              ),
      ),
      if (days == null && async.isLoading)
        const DaysSkeleton()
      else if (days == null)
        DaysError(error: async.error!, onRetry: () => ref.invalidate(animalDaysProvider))
      else ...[
        DayStrip(days: days, selected: day?.date, onTap: (d) => setState(() => _date = d)),
        if (day != null && !day.available)
          DayReasonCard(day: day)
        else if (day?.window != null)
          DayWindowCard(day: day!, method: method),
      ],
    ];
  }

  List<Widget> _totals(
    AppLocalizations l10n,
    AsyncValue<AnimalQuote> async,
    bool delivery,
    PaymentMethodOption? chosen,
    bool useWallet,
  ) {
    final q = async.value;
    if (q == null) {
      return [
        if (async.isLoading)
          const JSkeletonRow()
        else
          CheckoutErrorCard(
            title: l10n.animalLoadError,
            body: errorText(context, async.error!),
            onRetry: () => ref.invalidate(animalQuoteProvider),
          ),
      ];
    }
    return [
      if (!q.available) JNotice(dayReasonText(l10n, q.reason), tone: JNoticeTone.warning),
      CartTotals.values(
        subtotal: q.agreedPrice + q.packaging,
        discount: 0,
        deliveryFee: delivery ? q.deliveryFee : null,
        deposit: q.deposit,
        visitFeeCredit: q.credit,
        vat: q.vat,
        total: q.total,
      ),
      PaymentMethodsCard(
        methods: AsyncData(q.methods),
        chosen: chosen,
        frozen: _placing,
        onChoose: (m) => setState(() => _pay = m),
        onRetry: () {},
        useWallet: useWallet,
        onUseWallet: (on) => setState(() => _useWallet = on),
        remaining: q.methods.tender == null ? null : q.total - q.methods.tender!.walletAmount,
      ),
      Text(l10n.reviewTerms, style: JText.bodyM.copyWith(color: JColors.ink2)),
    ];
  }
}

/// One choice of a list; [prices] shows each option's extra at the end. The whole row is the tap target.
class _Choices extends StatelessWidget {
  const _Choices({required this.options, required this.selected, required this.onTap, this.prices = false});

  final List<ProductOption> options;
  final String? selected;
  final ValueChanged<String> onTap;
  final bool prices;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return CartCard(
      gap: JSpace.s4,
      children: [
        for (final o in options)
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () => onTap(o.id),
            child: Row(
              children: [
                Expanded(
                  child: JRadio(checked: o.id == selected, label: o.name.of(context.lang), onTap: () => onTap(o.id)),
                ),
                if (prices)
                  Text(
                    o.extraHalalas == 0 ? l10n.productFree : l10n.productExtra(formatHalalas(o.extraHalalas)),
                    style: JText.bodyM.copyWith(color: JColors.ink2),
                  ),
              ],
            ),
          ),
      ],
    );
  }
}
