import 'dart:async';
import 'dart:convert';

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
import 'package:jazlah/features/addresses/presentation/addresses_screen.dart' show addAddress;
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/checkout/domain/fulfilment.dart' show calendarDate;
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart' show CheckoutSteps, dayText;
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/occasions/presentation/occasion_detail_widgets.dart' show occasionWindowText;
import 'package:jazlah/features/occasions/presentation/occasion_wizard_widgets.dart';
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Guests are counted in tables of 30 (client, #959): 30, 60, 90 … up to 4980, the last multiple under the API max.
const occGuestStep = 30;

/// OCC-MOB-1 (#124): the request wizard (type → details → date and address), Figma 60 screens 1–3. The server
/// prices everything: the estimate card shows its answer as sent.
class OccasionWizardScreen extends ConsumerStatefulWidget {
  const OccasionWizardScreen({super.key});

  @override
  ConsumerState<OccasionWizardScreen> createState() => _OccasionWizardScreenState();
}

class _OccasionWizardScreenState extends ConsumerState<OccasionWizardScreen> {
  int _step = 1;

  // Step 1.
  String? _typeId;

  // Step 2.
  int _guests = occGuestStep;
  String? _productId;
  int _quantity = 1;
  bool _cook = false;
  String? _dishId;
  final _host = TextEditingController();
  final _notes = TextEditingController();

  /// Next was pressed with an invalid host name: show the error.
  bool _showErrors = false;

  // Step 3.
  OccasionFulfilment _fulfilment = OccasionFulfilment.delivery;
  String? _addressId;
  String? _date;
  ArrivalWindow? _window;
  final _location = TextEditingController();

  /// Addresses the server refused at POST (ADDRESS_NOT_COVERED).
  final Set<String> _refusedAddresses = {};

  /// VALIDATION_FAILED fields of the last POST, with the API's message.
  Set<String> _invalid = const {};
  String? _invalidMessage;

  OccasionEstimate? _estimate;

  /// A request for the current body is on its way: the card shows it loading, never the old total.
  bool _estimating = false;
  String? _estimateBody;
  int _estimateSeq = 0;
  Timer? _debounce;

  bool _busy = false;
  String? _key;
  String? _keyBody;

  @override
  void dispose() {
    _debounce?.cancel();
    _host.dispose();
    _notes.dispose();
    _location.dispose();
    super.dispose();
  }

  bool get _hostValid {
    final n = _host.text.trim().length;
    return n >= 2 && n <= 80;
  }

  ProductDetail? get _product => ref.read(occasionProductsProvider).value?.where((p) => p.id == _productId).firstOrNull;

  /// The product's default size, else its first available one.
  static String? _sizeId(ProductDetail p) {
    final open = p.sizes.where((s) => s.available);
    return open.where((s) => s.id == p.defaultSizeId).firstOrNull?.id ?? open.firstOrNull?.id;
  }

  /// The chosen address, else the default one, else the first.
  String? _address(List<Address>? all) {
    if (all == null || all.isEmpty) return null;
    return all.where((a) => a.id == _addressId).firstOrNull?.id ??
        all.where((a) => a.isDefault).firstOrNull?.id ??
        all.first.id;
  }

  /// The body, once everything it needs is chosen; null before.
  OccasionRequestInput? _input() {
    final lines = _lines();
    final address = _address(ref.read(addressesProvider).value);
    final delivery = _fulfilment == OccasionFulfilment.delivery;
    if (_typeId == null || lines == null || !_hostValid) return null;
    if (_date == null || _window == null || (delivery && address == null)) return null;
    return OccasionRequestInput(
      typeId: _typeId!,
      hostName: _host.text,
      guestCount: _guests,
      eventDate: _date!,
      window: _window!,
      fulfilment: _fulfilment,
      addressId: delivery ? address : null,
      locationNote: _location.text,
      lines: lines,
      notes: _notes.text,
    );
  }

  /// The lines, once an animal is chosen; the estimate needs nothing else (§5.1), so step 2 prices them.
  List<OccasionLineInput>? _lines() {
    final p = _product;
    final size = p == null ? null : _sizeId(p);
    if (p == null || size == null) return null;
    return [OccasionLineInput(productId: p.id, sizeId: size, quantity: _quantity, cookDishId: _cook ? _dishId : null)];
  }

  /// The estimate body: the lines on step 2; on step 3 also the place, day and window chosen so far, so the card's
  /// total is what the POST will charge.
  OccasionEstimateInput? _estimateInput() {
    final lines = _lines();
    if (lines == null) return null;
    if (_step < 3) return OccasionEstimateInput(lines: lines, fulfilment: _fulfilment);
    final delivery = _fulfilment == OccasionFulfilment.delivery;
    return OccasionEstimateInput(
      lines: lines,
      fulfilment: _fulfilment,
      addressId: delivery ? _address(ref.read(addressesProvider).value) : null,
      eventDate: _date,
      window: _date == null ? null : _window,
    );
  }

  /// setState, then a new estimate if the body changed (debounced; a stale answer is dropped).
  void _set(VoidCallback fn) {
    setState(fn);
    final input = _estimateInput();
    final body = input == null ? null : jsonEncode(input.toJson());
    if (body == _estimateBody) return;
    _estimateBody = body;
    _debounce?.cancel();
    final seq = ++_estimateSeq;
    setState(() {
      _estimate = null;
      _estimating = input != null;
    });
    if (input == null) return;
    _debounce = Timer(const Duration(milliseconds: 300), () async {
      OccasionEstimate? e;
      try {
        e = await ref.read(occasionsRepositoryProvider).estimate(input);
      } on Object {
        // No card: the POST answers with the reason.
      }
      if (mounted && seq == _estimateSeq) {
        setState(() {
          _estimate = e;
          _estimating = false;
        });
      }
    });
  }

  /// A new day list: the day and window chosen before may not exist any more.
  void _resetDay() {
    _date = null;
    _window = null;
  }

  void _back() {
    if (_step > 1) {
      _set(() => _step--);
    } else {
      popOrHome(context);
    }
  }

  Future<void> _submit() async {
    final input = _input();
    if (input == null || _busy) return;
    final l10n = AppLocalizations.of(context);
    // The same body retried keeps its key, so the server creates it once.
    final body = jsonEncode(input.toJson());
    if (body != _keyBody) {
      _key = newIdempotencyKey();
      _keyBody = body;
    }
    setState(() {
      _busy = true;
      _invalid = const {};
    });
    try {
      final d = await ref.read(occasionsRepositoryProvider).submit(input, idempotencyKey: _key);
      ref.invalidate(occasionsListProvider);
      if (!mounted) return;
      if (d.status == OccasionStatus.needsQuote) {
        showJToast(context, message: l10n.occSubmittedNeedsQuote, kind: JToastKind.info);
      }
      context.pushReplacement(Routes.occasion(d.id));
    } on Object catch (e) {
      if (!mounted) return;
      final err = ApiError.from(e);
      switch (err.code) {
        case 'VALIDATION_FAILED':
          setState(() {
            _invalid = err.invalidFields;
            _invalidMessage = errorText(context, e);
            if (_invalid.any((f) => f == 'hostName' || f == 'guestCount' || f.startsWith('lines'))) _step = 2;
          });
          showJToast(context, message: errorText(context, e), kind: JToastKind.error);
        case 'DAY_FULL' || 'DAY_NOT_AVAILABLE':
          ref.invalidate(availabilityProvider);
          _set(_resetDay);
          showJToast(
            context,
            message: err.code == 'DAY_FULL' ? l10n.occErrDayFull : l10n.occErrDayNotAvailable,
            kind: JToastKind.error,
          );
        case 'ADDRESS_NOT_COVERED':
          setState(() => _refusedAddresses.add(input.addressId ?? ''));
        case 'FULFILMENT_NOT_SUPPORTED':
          showJToast(context, message: l10n.occErrFulfilmentNotSupported, kind: JToastKind.error);
        default:
          showJToast(context, message: errorText(context, e), kind: JToastKind.error);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    // Watched on every step, so the lists stay while the customer goes back and forth.
    final types = ref.watch(occasionTypesProvider);
    final products = ref.watch(occasionProductsProvider);
    // The default address arrives after step 3 opens: price with it once it does.
    ref.listen(addressesProvider, (_, _) {
      if (_step == 3) _set(() {});
    });
    final (body, cta) = switch (_step) {
      1 => _typeStep(l10n, types),
      2 => _detailsStep(l10n, products),
      _ => _dateStep(l10n),
    };
    final keyboard = MediaQuery.viewInsetsOf(context).bottom > 0;
    final ctaPadding = EdgeInsets.fromLTRB(
      JSpace.s16,
      0,
      JSpace.s16,
      JSpace.s16 + (keyboard ? 0 : MediaQuery.viewPaddingOf(context).bottom),
    );
    return PopScope(
      canPop: _step == 1,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _back();
      },
      child: Scaffold(
        body: SafeArea(
          bottom: false,
          child: Column(
            children: [
              JAppHeader.page(title: l10n.occTitle, cartLabel: l10n.cart, onBack: _back),
              Expanded(
                // With the keyboard up the button scrolls with the step, so a short screen does not overflow (QA N-6).
                // Keyed by step: the next step opens at its top, not at the previous step's offset.
                child: CustomScrollView(
                  key: ValueKey(_step),
                  slivers: [
                    SliverPadding(
                      padding: const EdgeInsets.all(JSpace.s16),
                      sliver: SliverList.list(
                        children: _gap([
                          Text(
                            l10n.occStep(
                              _step,
                              CheckoutSteps.total,
                              [
                                l10n.occStepType,
                                l10n.occStepDetails,
                                l10n.occStepDate,
                              ][_step - 1],
                            ),
                            style: JText.labelM.copyWith(color: JColors.ink2),
                          ),
                          CheckoutSteps(step: _step),
                          ...body,
                        ]),
                      ),
                    ),
                    if (keyboard)
                      SliverPadding(
                        padding: ctaPadding,
                        sliver: SliverToBoxAdapter(child: cta),
                      ),
                  ],
                ),
              ),
              if (!keyboard) Padding(padding: ctaPadding, child: cta),
            ],
          ),
        ),
      ),
    );
  }

  (List<Widget>, Widget) _typeStep(AppLocalizations l10n, AsyncValue<List<OccasionType>> types) {
    final next = JButton(
      label: l10n.occNext,
      expand: true,
      onPressed: _typeId == null ? null : () => setState(() => _step = 2),
    );
    if (types.hasError && !types.isLoading) {
      return (
        [
          CatalogErrorPanel(
            error: types.error!,
            title: l10n.occTypesError,
            body: l10n.occCheckConnection,
            onRetry: () => ref.invalidate(occasionTypesProvider),
          ),
        ],
        next,
      );
    }
    final list = types.value;
    if (list == null) return ([for (var i = 0; i < 3; i++) const JSkeletonRow()], next);
    if (list.isEmpty) {
      return (
        [
          JEmptyState(
            kind: JEmptyStateKind.search,
            title: l10n.occTypesEmptyTitle,
            body: l10n.occTypesEmptyBody,
            actionLabel: l10n.occContactUs,
            onAction: () => context.push(Routes.support),
          ),
        ],
        next,
      );
    }
    return (
      [
        Text(l10n.occWhatType, style: JText.h2),
        for (var r = 0; r < list.length; r += 2)
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final i in [r, r + 1]) ...[
                  if (i > r) const SizedBox(width: JSpace.s8),
                  Expanded(
                    child: i < list.length
                        ? OccasionTypeCard(
                            type: list[i],
                            selected: list[i].id == _typeId,
                            onTap: () => _set(() => _typeId = list[i].id),
                          )
                        : const SizedBox.shrink(),
                  ),
                ],
              ],
            ),
          ),
        Text(l10n.occQuoteNote, style: JText.bodyM.copyWith(color: JColors.ink2)),
      ],
      next,
    );
  }

  (List<Widget>, Widget) _detailsStep(AppLocalizations l10n, AsyncValue<List<ProductDetail>> products) {
    final lang = context.lang;
    final hostError = _showErrors && !_hostValid;
    final next = JButton(
      label: l10n.occNext,
      expand: true,
      onPressed: _product == null || hostError
          ? null
          : () {
              if (!_hostValid) return setState(() => _showErrors = true);
              _set(() => _step = 3);
            },
    );
    if (products.hasError && !products.isLoading) {
      return (
        [
          CatalogErrorPanel(
            error: products.error!,
            title: l10n.occDetailsError,
            body: l10n.occDetailsErrorBody,
            onRetry: () => ref.invalidate(occasionProductsProvider),
          ),
        ],
        next,
      );
    }
    final list = products.value;
    if (list == null) return ([for (var i = 0; i < 3; i++) const JSkeletonRow()], next);
    final p = _product;
    Widget stepperRow(String label, int value, int max, ValueChanged<int> onChanged, {int step = 1}) => Row(
      children: [
        Expanded(child: Text(label, style: JText.labelM)),
        JStepper(
          value: value,
          min: step,
          max: max,
          step: step,
          onChanged: onChanged,
          decreaseLabel: l10n.productDecrease,
          increaseLabel: l10n.productIncrease,
        ),
      ],
    );
    String? serverError(String field) => _invalid.contains(field) ? _invalidMessage : null;
    return (
      [
        // First, so its «مطلوب» error is in view when Next refuses (client, #959).
        JTextField(
          label: l10n.occHostName,
          placeholder: l10n.occHostNamePlaceholder,
          helperText: l10n.occHostNameHint,
          errorText: hostError || _invalid.contains('hostName') ? l10n.occHostNameRequired : null,
          controller: _host,
          inputFormatters: [LengthLimitingTextInputFormatter(80)],
          onChanged: (_) => _set(() => _invalid = {..._invalid}..remove('hostName')),
        ),
        stepperRow(l10n.occGuests, _guests, 4980, (v) => _set(() => _guests = v), step: occGuestStep),
        Text(l10n.occAnimalType, style: JText.labelM),
        Wrap(
          spacing: JSpace.s8,
          runSpacing: JSpace.s8,
          children: [
            for (final o in list)
              JChip(
                label: o.name.of(lang),
                selected: o.id == _productId,
                onTap: () => _set(() {
                  if (_productId == o.id) return;
                  _productId = o.id;
                  _cook = false;
                  _dishId = null;
                }),
              ),
          ],
        ),
        if (p != null) ...[
          stepperRow(l10n.occQuantity, _quantity, 100, (v) => _set(() => _quantity = v)),
          if (p.cookOptions.isNotEmpty) ...[
            JSwitch(
              label: p.cookOptions.length == 1
                  ? l10n.occCookSwitchDish(p.cookOptions.first.name.of(lang))
                  : l10n.occCookSwitch,
              checked: _cook,
              onChanged: (on) => _set(() {
                _cook = on;
                _dishId = on ? p.cookOptions.first.dishId : null;
                // Pickup is refused with a cook dish (FULFILMENT_NOT_SUPPORTED).
                if (on && _fulfilment == OccasionFulfilment.pickup) {
                  _fulfilment = OccasionFulfilment.delivery;
                  _resetDay();
                }
              }),
            ),
            if (_cook)
              Wrap(
                spacing: JSpace.s8,
                runSpacing: JSpace.s8,
                children: [
                  for (final c in p.cookOptions)
                    JChip(
                      label: c.name.of(lang),
                      selected: c.dishId == _dishId,
                      onTap: () => _set(() => _dishId = c.dishId),
                    ),
                ],
              ),
          ],
        ],
        if (_estimate != null || _estimating) OccasionEstimateCard(estimate: _estimate),
        JTextField(
          label: l10n.occNotes,
          helperText: l10n.occNotesReviewHint,
          errorText: serverError('notes'),
          controller: _notes,
          maxLines: 4,
          inputFormatters: [LengthLimitingTextInputFormatter(500)],
        ),
      ],
      next,
    );
  }

  (List<Widget>, Widget) _dateStep(AppLocalizations l10n) {
    final cooked = _cook && _dishId != null;
    final delivery = _fulfilment == OccasionFulfilment.delivery;
    final addresses = ref.watch(addressesProvider);
    final addressId = _address(addresses.value);
    final asks = !delivery || addressId != null;
    final av = asks
        ? ref.watch(availabilityProvider((fulfilment: _fulfilment, addressId: delivery ? addressId : null)))
        : null;
    final a = av?.value;
    final covered = a != null && a.covered && !(delivery && _refusedAddresses.contains(addressId));
    final days = a == null
        ? const <AvailabilityDay>[]
        : [
            for (final d in a.days)
              if (a.earliestDate == null || d.date.compareTo(a.earliestDate!) >= 0) d,
          ];
    final day = days.where((d) => d.date == _date && d.status == OccasionDayStatus.available).firstOrNull;
    final ready = covered && day != null && _window != null && _input() != null && !_busy;
    final submit = JButton(label: l10n.occSubmit, expand: true, loading: _busy, onPressed: ready ? _submit : null);

    void fulfil(OccasionFulfilment f) => _set(() {
      _fulfilment = f;
      _resetDay();
    });
    String window(ArrivalWindow w) => occasionWindowText(l10n, w.start, w.end, delivery: delivery);

    void retry() => ref.invalidate(availabilityProvider);
    return (
      [
        Text(l10n.occFulfilment, style: JText.labelM),
        Row(
          children: [
            Expanded(
              child: JChip(
                label: l10n.occDelivery,
                selected: delivery,
                onTap: () => fulfil(OccasionFulfilment.delivery),
              ),
            ),
            const SizedBox(width: JSpace.s8),
            Expanded(
              child: JChip(
                label: l10n.occPickup,
                selected: !delivery,
                onTap: cooked ? null : () => fulfil(OccasionFulfilment.pickup),
              ),
            ),
          ],
        ),
        if (cooked) Text(l10n.occPickupCookDisabled, style: JText.bodyM.copyWith(color: JColors.ink2)),
        if (delivery) ...[
          Row(
            children: [
              Expanded(child: Text(l10n.occAddress, style: JText.labelM)),
              JButton(
                label: l10n.addrAddShort,
                variant: JButtonVariant.ghost,
                size: JButtonSize.s,
                onPressed: () => addAddress(context, ref),
              ),
            ],
          ),
          if (addresses.hasError && !addresses.isLoading)
            CatalogErrorPanel(
              error: addresses.error!,
              title: l10n.addrLoadError,
              body: l10n.addrLoadErrorBody,
              onRetry: () => ref.invalidate(addressesProvider),
            )
          else if (!addresses.hasValue)
            const JSkeletonRow()
          else if (addresses.value!.isEmpty)
            Text(l10n.occChooseAddress, style: JText.bodyM.copyWith(color: JColors.ink2))
          else
            for (final ad in addresses.value!)
              JCard(
                selected: ad.id == addressId,
                onTap: () => _set(() {
                  _addressId = ad.id;
                  _resetDay();
                }),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(ad.label, style: JText.labelM),
                    if (ad.line(context.lang == 'en' ? ', ' : '، ') case final line when line.isNotEmpty)
                      Text(line, style: JText.bodyM.copyWith(color: JColors.ink2)),
                  ],
                ),
              ),
        ] else if (a?.pickupPoint case final point?)
          OccasionInfoCard(
            icon: JIcons.storefront,
            title: point.name.of(context.lang),
            body: point.address.of(context.lang),
          ),
        if (av != null)
          ...switch (av) {
            AsyncValue(:final error?) when !av.isLoading => [
              CatalogErrorPanel(
                error: error,
                title: l10n.occDaysError,
                body: l10n.occCheckConnection,
                onRetry: retry,
              ),
            ],
            AsyncValue(hasValue: false) => [for (var i = 0; i < 2; i++) const JSkeletonRow()],
            _ when !covered => [
              OccasionBanner(title: l10n.occOutOfCoverageTitle, body: l10n.occOutOfCoverageBody),
            ],
            _ when days.isEmpty => [
              OccasionBanner(title: l10n.occDaysEmptyTitle, body: l10n.occDaysEmptyBody),
            ],
            _ => [
              Text(l10n.occEventDay, style: JText.labelM),
              OccasionDayStrip(
                days: days,
                selected: day?.date,
                onTap: (d) => _set(() {
                  _date = d;
                  if (!a.arrivalWindows.contains(_window)) _window = a.arrivalWindows.firstOrNull;
                }),
              ),
              if (day != null && a.arrivalWindows.length > 1)
                Wrap(
                  spacing: JSpace.s8,
                  runSpacing: JSpace.s8,
                  children: [
                    for (final w in a.arrivalWindows)
                      JChip(label: window(w), selected: w == _window, onTap: () => _set(() => _window = w)),
                  ],
                ),
              if (day != null && _window != null)
                OccasionInfoCard(
                  icon: JIcons.clock,
                  title: window(_window!),
                  body: l10n.occRiyadhTime(dayText(context, calendarDate(day.date))),
                )
              else
                OccasionInfoCard(icon: JIcons.clock, title: l10n.occChooseDayFirst),
            ],
          },
        JTextField(
          label: l10n.occLocationNote,
          errorText: _invalid.contains('locationNote') ? _invalidMessage : null,
          controller: _location,
          maxLines: 2,
          inputFormatters: [LengthLimitingTextInputFormatter(300)],
          onChanged: (_) => _set(() {}),
        ),
        if (_estimate != null || _estimating) OccasionEstimateCard(estimate: _estimate),
      ],
      submit,
    );
  }
}

List<Widget> _gap(List<Widget> children) => [
  for (final (i, c) in children.indexed) ...[if (i > 0) const SizedBox(height: JSpace.s12), c],
];
