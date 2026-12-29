import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/addresses/presentation/address_providers.dart';
import 'package:jazlah/features/addresses/presentation/addresses_screen.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/adha/presentation/adha_selection.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/checkout/presentation/checkout_providers.dart';
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart';
import 'package:jazlah/features/checkout/presentation/review_screen.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Checkout step 1: method, address and day (Figma 118-9638 delivery, 118-9741 pickup, 118-9829 calendar,
/// 118-10052 paused, 118-10144 loading, 118-10199 no covered address, 118-10251 days error, 118-10342 closed,
/// 118-10426 full, 118-10510 past cutoff). The server computes the days; this screen only shows them.
class CheckoutScreen extends ConsumerStatefulWidget {
  const CheckoutScreen({super.key});

  @override
  ConsumerState<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends ConsumerState<CheckoutScreen> {
  Fulfilment? _method;
  String? _addressId;

  /// The day tapped last; a disabled one shows its reason instead of the window.
  String? _date;

  /// The Adha slot tapped last (adha.md §4.3); cleared with another day.
  String? _slotId;

  /// A slot refused as full (DAY_FULL): the saved or picked slot is no longer suggested, the customer picks one.
  bool _slotRefused = false;
  bool _saving = false;

  void _pickDay(String date) => setState(() {
    _date = date;
    _slotId = null;
  });

  Future<void> _save(FulfilmentChoice choice) async {
    setState(() => _saving = true);
    try {
      await ref.read(checkoutRepositoryProvider).save(choice);
      // The cart now carries the fulfilment (and the delivery fee for delivery).
      ref.invalidate(cartProvider);
      if (mounted) unawaited(_review());
    } on Object catch (e) {
      _refused(ApiError.from(e).code);
      if (mounted) {
        showJToast(
          context,
          message: checkoutErrorText(context, e, adha: choice.slotId != null),
          kind: JToastKind.error,
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  /// The review step; placing the order may send the customer back here, or on to the cart, with the code.
  Future<void> _review() async {
    final code = await context.push<String>(Routes.checkoutReview);
    if (code == null || !mounted) return;
    if (reviewExit(code) == ReviewExit.cart) {
      ref.invalidate(cartProvider); // re-read: the price or coupon banner shows why
      popOrCart(context);
    } else {
      _refused(code);
    }
  }

  /// Whatever the server refused may have changed under the screen: ask again.
  void _refused(String code) {
    switch (code) {
      case FulfilmentError.orderingPaused:
        ref.invalidate(orderingPauseProvider);
      case FulfilmentError.addressNotCovered || 'NOT_FOUND':
        // The address left coverage or was deleted: reload the book and choose again.
        ref.invalidate(addressesProvider);
        if (mounted) setState(() => _addressId = null);
      case FulfilmentError.dayFull ||
          FulfilmentError.dayNotAvailable ||
          FulfilmentError.notSupported ||
          OrderError.fulfilmentRequired ||
          AdhaError.slotRequired ||
          AdhaError.cutNotAllowed ||
          AdhaError.cookingNotAllowed:
        ref.invalidate(checkoutDaysProvider);
        if (code == FulfilmentError.dayFull && mounted) {
          setState(() {
            _slotId = null; // the slot filled up
            _slotRefused = true;
          });
        }
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final cart = ref.watch(cartProvider);
    final addresses = ref.watch(addressesProvider);
    final pauseAsync = ref.watch(orderingPauseProvider);
    final pause = pauseAsync.value;
    final method = _method ?? cart.value?.fulfilment?.method ?? Fulfilment.delivery;
    final loading =
        !cart.hasValue ||
        (!addresses.hasValue && !addresses.hasError) ||
        (!pauseAsync.hasValue && !pauseAsync.hasError);

    final covered = addresses.value?.where((a) => a.covered).toList() ?? const <Address>[];
    String? pick(String? id) => covered.any((a) => a.id == id) ? id : null;
    final addressId =
        pick(_addressId) ??
        pick(cart.value?.fulfilment?.addressId) ??
        covered.where((a) => a.isDefault).firstOrNull?.id ??
        covered.firstOrNull?.id;

    final pickup = cart.value?.pickup;
    final asksDays = method == Fulfilment.pickup || addressId != null;
    final daysAsync = asksDays
        ? ref.watch(
            checkoutDaysProvider((
              method: method,
              addressId: method == Fulfilment.delivery ? addressId : null,
            )),
          )
        : null;
    final days = daysAsync?.value ?? const <CheckoutDay>[];
    bool known(String? date) => days.any((d) => d.date == date);
    final saved = cart.value?.fulfilment;
    // An Adha cart answers season days with slots (§4.3); its slot is required. The cart's saved day and slot win;
    // else the day screen's choice for this cart's store (and product) prefills it.
    final adha = days.any((d) => d.slots.isNotEmpty);
    final lines = cart.value?.lines ?? const <CartLine>[];
    final selection = adha && saved == null ? ref.watch(adhaSelectionProvider) : null;
    final picked = selection != null && cart.value != null && selection.fitsCart(cart.value!)
        ? (date: selection.date, slotId: selection.slotId)
        : saved == null
        ? null
        : (date: saved.date, slotId: saved.slotId);
    // An Adha cart holds Adha lines only: each one books its quantity of carcasses in the slot (§4.3).
    final carcasses = lines.fold(0, (n, l) => n + l.item.quantity);
    bool open(String? date) => days.any((d) => d.date == date && d.available);
    final date =
        (known(_date) ? _date : null) ??
        (open(picked?.date) ? picked!.date : null) ??
        days.where((d) => d.available).firstOrNull?.date;
    final day = days.where((d) => d.date == date).firstOrNull;
    final slotId = _slotId ?? (!_slotRefused && picked != null && date == picked.date ? picked.slotId : null);
    final slot = day?.slots.where((s) => s.id == slotId && adhaSlotFits(s, carcasses)).firstOrNull;

    final paused = pause?.isPaused ?? false;
    final ready =
        !loading &&
        !paused &&
        !_saving &&
        (day?.available ?? false) &&
        (!adha || slot != null) &&
        // Pickup needs no point to continue: the API sends the pickup point once the fulfilment is saved, and refuses
        // a store without pickup.
        // shortcut: no pickup card before the save until the cart answers the store's pickup point, an ask for
        // SCH-API-2 #69 (not-built-yet.md).
        (method == Fulfilment.pickup || addressId != null);

    Widget body;
    if (cart.hasError && !cart.hasValue) {
      body = Center(
        child: CatalogErrorPanel(
          error: cart.error!,
          title: l10n.cartErrorTitle,
          body: l10n.cartErrorBody,
          onRetry: () => ref.invalidate(cartProvider),
        ),
      );
    } else {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: _gap([
          if (paused) PausedBanner(message: pause!.message(context.lang)),
          CheckoutSteps(step: 1, name: l10n.checkoutStepFulfilment),
          MethodToggle(
            method: method,
            onChanged: (m) => setState(() => _method = m),
          ),
          if (loading)
            for (var i = 0; i < 4; i++) const JSkeletonRow()
          else if (method == Fulfilment.delivery)
            ..._delivery(addresses, covered, addressId)
          else if (pickup != null) ...[
            CheckoutTitleRow(title: l10n.checkoutPickupPlace),
            PickupCard(pickup: pickup),
          ],
          if (!loading && daysAsync != null) ...[
            CheckoutTitleRow(
              title: method == Fulfilment.delivery ? l10n.checkoutDeliveryDay : l10n.checkoutPickupDay,
              action: days.isEmpty
                  ? null
                  : CheckoutLinkButton(
                      icon: JIcons.calendarBlank,
                      label: l10n.checkoutCalendar,
                      onTap: () async {
                        final picked = await showJBottomSheet<String>(
                          context,
                          title: method == Fulfilment.delivery
                              ? l10n.checkoutChooseDeliveryDay
                              : l10n.checkoutChoosePickupDay,
                          builder: (_) => CalendarSheet(days: days, selected: date),
                        );
                        if (picked != null && mounted) _pickDay(picked);
                      },
                    ),
            ),
            ...switch (daysAsync) {
              AsyncValue(:final error?) when !daysAsync.isLoading => [
                DaysError(error: error, onRetry: () => ref.invalidate(checkoutDaysProvider)),
              ],
              AsyncValue(hasValue: false) => [const DaysSkeleton()],
              _ => [
                DayStrip(days: days, selected: date, onTap: _pickDay),
                if (day != null && (!day.available || day.window != null))
                  day.available
                      ? DayWindowCard(day: day, method: method, window: slot?.window)
                      : DayReasonCard(day: day),
                if (adha && (day?.available ?? false))
                  AdhaSlots(
                    slots: day!.slots,
                    carcasses: carcasses,
                    selected: slot?.id,
                    onTap: (id) => setState(() => _slotId = id),
                  ),
                if ((day?.available ?? false) && !paused) DaysLegend(days: days),
              ],
            },
          ],
        ]),
      );
    }

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.checkoutTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            // A save on its way freezes the choices it is saving.
            Expanded(
              child: AbsorbPointer(absorbing: _saving, child: body),
            ),
            Padding(
              padding: EdgeInsets.fromLTRB(
                JSpace.s16,
                0,
                JSpace.s16,
                JSpace.s16 + MediaQuery.viewPaddingOf(context).bottom,
              ),
              child: JButton(
                label: l10n.cartCheckout,
                expand: true,
                loading: _saving,
                onPressed: ready
                    ? () => _save(
                        FulfilmentChoice(
                          method: method,
                          date: date!,
                          addressId: method == Fulfilment.delivery ? addressId : null,
                          slotId: slot?.id,
                          slot: slot?.window,
                        ),
                      )
                    : null,
              ),
            ),
          ],
        ),
      ),
    );
  }

  List<Widget> _delivery(AsyncValue<List<Address>> addresses, List<Address> covered, String? selected) {
    final l10n = AppLocalizations.of(context);
    Future<void> add() async {
      final before = {...?addresses.value?.map((a) => a.id)};
      await addAddress(context, ref);
      if (!mounted) return;
      // A new covered address is the one the customer wants to use.
      try {
        final added = (await ref.read(addressesProvider.future)).where((a) => a.covered && !before.contains(a.id));
        if (added.isNotEmpty && mounted) setState(() => _addressId = added.first.id);
      } on Object {
        // The addresses error card handles retry if reload fails.
      }
    }

    if (addresses.hasError && !addresses.isLoading) {
      return [
        CheckoutErrorCard(
          title: l10n.addrLoadError,
          body: l10n.addrLoadErrorBody,
          onRetry: () => ref.invalidate(addressesProvider),
        ),
      ];
    }
    if (covered.isEmpty) return [NoCoveredAddress(onAdd: add)];
    return [
      CheckoutTitleRow(
        title: l10n.checkoutDeliveryAddress,
        action: CheckoutLinkButton(icon: JIcons.plus, label: l10n.addrAddShort, onTap: add),
      ),
      for (final a in addresses.value!)
        CheckoutAddressCard(
          address: a,
          selected: a.id == selected,
          onTap: a.covered ? () => setState(() => _addressId = a.id) : null,
        ),
    ];
  }
}

List<Widget> _gap(List<Widget> children) => [
  for (final (i, c) in children.indexed) ...[if (i > 0) const SizedBox(height: JSpace.s12), c],
];
