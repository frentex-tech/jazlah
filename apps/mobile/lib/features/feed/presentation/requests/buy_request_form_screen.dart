import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_format.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_card.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «1850.00» → 185000 halalas; null when it isn't an amount of at most 2 decimals in the API's range.
int? parseBudgetHalalas(String text) {
  final m = RegExp(r'^(\d{1,7})(?:\.(\d{1,2}))?$').firstMatch(text.trim());
  if (m == null) return null;
  final halalas = int.parse(m[1]!) * 100 + int.parse((m[2] ?? '').padRight(2, '0'));
  return halalas >= 1 && halalas <= 100000000 ? halalas : null;
}

/// Today in Riyadh (UTC+3, no DST), as a date.
DateTime _riyadhToday() {
  final r = DateTime.now().toUtc().add(const Duration(hours: 3));
  return DateTime(r.year, r.month, r.day);
}

/// «طلب شراء جديد» (FED-MOB-1 #152, Figma 131-50341; filled 131-50361, error 131-50381, posting 131-50401, banned
/// 131-50421): type, quantity + unit (+ weight for bale/bag), budget, city, needed-by and notes (feed.md §4.5).
class BuyRequestFormScreen extends ConsumerStatefulWidget {
  const BuyRequestFormScreen({super.key});

  @override
  ConsumerState<BuyRequestFormScreen> createState() => _BuyRequestFormScreenState();
}

class _BuyRequestFormScreenState extends ConsumerState<BuyRequestFormScreen> {
  static const List<FeedUnit> units = [FeedUnit.bale, FeedUnit.ton, FeedUnit.kg, FeedUnit.bag];

  String? _typeId;
  FeedUnit? _unit;
  String? _city;
  DateTime? _neededBy;
  final _quantity = TextEditingController();
  final _weight = TextEditingController();
  final _budget = TextEditingController();
  final _cityText = TextEditingController();
  final _notes = TextEditingController();

  /// One key per content, as the complaint form: a retry of the same body posts once, an edit gets a new key.
  String _key = newIdempotencyKey();
  FeedBuyRequestDraft? _sent;
  bool _busy = false;
  bool _banned = false;

  /// Field errors show after a submit (or once the quantity was typed and cleared); the API's own refusals too.
  bool _checked = false;
  bool _quantityTouched = false;
  Set<String> _invalid = const {};

  @override
  void initState() {
    super.initState();
    for (final c in [_quantity, _weight, _budget, _cityText, _notes]) {
      c.addListener(() => setState(() => _invalid = const {}));
    }
    _quantity.addListener(() => _quantityTouched |= _quantity.text.isNotEmpty);
  }

  @override
  void dispose() {
    for (final c in [_quantity, _weight, _budget, _cityText, _notes]) {
      c.dispose();
    }
    super.dispose();
  }

  int? get _quantityValue {
    final q = int.tryParse(_quantity.text);
    return q != null && q >= 1 && q <= 1000000 ? q : null;
  }

  bool get _weighs => _unit?.hasWeight ?? false;

  int? get _weightValue => int.tryParse(_weight.text);

  bool get _weightOk => !_weighs || _weight.text.isEmpty || (_weightValue! >= 1 && _weightValue! <= 2000);

  bool get _budgetOk => _budget.text.trim().isEmpty || parseBudgetHalalas(_budget.text) != null;

  String get _cityValue => (_city ?? _cityText.text).trim();

  bool get _ready => _typeId != null && _unit != null && _quantity.text.isNotEmpty && _cityValue.length >= 2 && !_busy;

  String? get _quantityError {
    if (_invalid.contains('quantity')) return AppLocalizations.of(context).feedQuantityInvalid;
    if (_quantity.text.isEmpty) return _quantityTouched ? AppLocalizations.of(context).feedQuantityRequired : null;
    return _checked && _quantityValue == null ? AppLocalizations.of(context).feedQuantityInvalid : null;
  }

  Future<void> _pickDate() async {
    final today = _riyadhToday();
    final picked = await showDatePicker(
      context: context,
      initialDate: _neededBy ?? today,
      firstDate: today,
      lastDate: today.add(const Duration(days: 60)),
    );
    if (picked != null && mounted) setState(() => _neededBy = picked);
  }

  Future<void> _send() async {
    setState(() => _checked = true);
    final quantity = _quantityValue;
    if (quantity == null || !_weightOk || !_budgetOk) return;
    final notes = _notes.text.trim();
    final draft = FeedBuyRequestDraft(
      typeId: _typeId!,
      quantity: quantity,
      unit: _unit!,
      unitWeightKg: _weighs && _weight.text.isNotEmpty ? _weightValue : null,
      budgetHalalasPerUnit: _budget.text.trim().isEmpty ? null : parseBudgetHalalas(_budget.text),
      city: _cityValue,
      neededBy: _neededBy == null ? null : DateFormat('yyyy-MM-dd').format(_neededBy!),
      notes: notes.isEmpty ? null : notes,
    );
    if (_sent != null && _sent != draft) _key = newIdempotencyKey();
    _sent = draft;
    setState(() => _busy = true);
    final l10n = AppLocalizations.of(context);
    try {
      await ref.read(feedRepositoryProvider).createBuyRequest(draft, idempotencyKey: _key);
      invalidateFeedReads(ref);
      ref.invalidate(feedMyOpenRequestIdsProvider);
      if (!mounted) return;
      showJToast(context, message: l10n.feedRequestPosted);
      context.canPop() ? context.pop() : context.go(Routes.feedRequests);
    } on Object catch (e) {
      if (!mounted) return;
      final error = ApiError.from(e);
      void toast(String m) => showJToast(context, message: m, kind: JToastKind.error);
      switch (error.code) {
        case 'FEED_BANNED':
          ref.invalidate(feedMeProvider);
          setState(() => _banned = true);
        case 'FEED_BUY_REQUEST_LIMIT':
          final max = error.details is Map ? (error.details! as Map)['max'] : null;
          toast(l10n.feedErrBuyRequestLimit(max is int ? max : 10));
        case 'FEED_TYPE_HIDDEN':
          ref.invalidate(feedTypesProvider);
          setState(() => _typeId = null);
          toast(l10n.feedErrTypeHidden);
        case 'FEATURE_DISABLED':
          toast(l10n.featureUnavailable);
          popOrHome(context);
        case 'VALIDATION_FAILED' when error.invalidFields.isNotEmpty:
          setState(() => _invalid = error.invalidFields);
        default:
          toast(errorText(context, e));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final types = ref.watch(feedTypesProvider);
    final cities = ref.watch(feedCitiesProvider).value ?? const <String>[];
    final banned = _banned || (ref.watch(feedMeProvider).value?.feedBanned ?? false);

    Widget group(String label, List<Widget> chips, {String? error}) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: JText.labelM),
        const SizedBox(height: JSpace.s8),
        // Figma packs the chips to the left in Arabic too (house convention: as drawn).
        SizedBox(
          width: double.infinity,
          child: Wrap(spacing: JSpace.s8, runSpacing: JSpace.s8, alignment: WrapAlignment.end, children: chips),
        ),
        if (error != null) ...[
          const SizedBox(height: JSpace.s8),
          Text(error, style: JText.bodyM.copyWith(color: JColors.danger)),
        ],
      ],
    );

    final Widget body;
    if (banned) {
      body = Center(
        child: SingleChildScrollView(
          child: JEmptyState(
            kind: JEmptyStateKind.denied,
            title: l10n.feedPostingPausedTitle,
            body: l10n.feedPostingPausedBody,
            actionLabel: l10n.orderContactSupport,
            onAction: () => unawaited(context.push(Routes.support)),
          ),
        ),
      );
    } else if (types.value == null && types.hasError) {
      body = Center(
        child: SingleChildScrollView(
          child: CatalogErrorPanel(
            error: types.error!,
            title: l10n.feedRequestsErrorTitle,
            body: l10n.feedRequestsErrorBody,
            onRetry: () => ref.invalidate(feedTypesProvider),
          ),
        ),
      );
    } else if (types.value == null) {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: const [
          JSkeletonRow(),
          SizedBox(height: JSpace.s12),
          JSkeletonRow(),
        ],
      );
    } else {
      final on = !_busy;
      final needed = _neededBy;
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          Text(l10n.feedRequestFormHeading, style: JText.h1),
          const SizedBox(height: JSpace.s8),
          Text(l10n.feedRequestFormSubtitle, style: JText.bodyM.copyWith(color: JColors.ink2)),
          const SizedBox(height: JSpace.s16),
          group(l10n.feedTypeLabel, [
            for (final t in types.value!)
              JChip(
                label: t.name.of(l10n.localeName),
                selected: _typeId == t.id,
                onTap: on ? () => setState(() => _typeId = t.id) : null,
              ),
          ]),
          const SizedBox(height: JSpace.s16),
          JTextField(
            label: l10n.feedRequestQuantityLabel,
            placeholder: l10n.feedRequestQuantityPlaceholder,
            helperText: l10n.feedRequestQuantityHint,
            errorText: _quantityError,
            controller: _quantity,
            enabled: on,
            keyboardType: TextInputType.number,
            inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(7)],
          ),
          const SizedBox(height: JSpace.s16),
          group(l10n.feedUnitLabel, [
            for (final u in units)
              JChip(
                label: feedUnitLabel(l10n, u),
                selected: _unit == u,
                onTap: on ? () => setState(() => _unit = u) : null,
              ),
          ]),
          if (_weighs) ...[
            const SizedBox(height: JSpace.s16),
            JTextField(
              label: l10n.feedUnitWeightLabel,
              placeholder: l10n.feedUnitWeightPlaceholder,
              helperText: l10n.feedUnitWeightHint,
              errorText: (_checked && !_weightOk) || _invalid.contains('unitWeightKg')
                  ? l10n.feedUnitWeightInvalid
                  : null,
              controller: _weight,
              enabled: on,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(4)],
            ),
          ],
          const SizedBox(height: JSpace.s16),
          JTextField(
            label: l10n.feedBudgetLabel,
            placeholder: l10n.feedBudgetPlaceholder,
            helperText: l10n.feedBudgetHint,
            errorText: (_checked && !_budgetOk) || _invalid.contains('budgetHalalasPerUnit')
                ? l10n.feedBudgetInvalid
                : null,
            controller: _budget,
            enabled: on,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            inputFormatters: [
              FilteringTextInputFormatter.allow(RegExp('[0-9.]')),
              LengthLimitingTextInputFormatter(10),
            ],
          ),
          const SizedBox(height: JSpace.s16),
          if (cities.isNotEmpty)
            group(l10n.feedCityLabel, [
              for (final c in cities)
                JChip(label: c, selected: _city == c, onTap: on ? () => setState(() => _city = c) : null),
            ], error: _invalid.contains('city') ? l10n.feedCityRequired : null)
          else
            // No city list (it failed or is empty): the city is free text (D-3).
            JTextField(
              label: l10n.feedCityLabel,
              controller: _cityText,
              enabled: on,
              errorText: _invalid.contains('city') ? l10n.feedCityRequired : null,
              inputFormatters: [LengthLimitingTextInputFormatter(50)],
            ),
          const SizedBox(height: JSpace.s16),
          Text(l10n.feedNeededByLabel, style: JText.labelM.copyWith(color: JColors.ink2)),
          const SizedBox(height: JSpace.s8),
          Semantics(
            button: true,
            label: l10n.feedNeededByLabel,
            child: InkWell(
              onTap: on ? _pickDate : null,
              borderRadius: BorderRadius.circular(JRadius.sm),
              child: Container(
                height: 52,
                padding: const EdgeInsetsDirectional.only(start: JSpace.s16, end: JSpace.s4),
                decoration: BoxDecoration(
                  color: JColors.paper,
                  borderRadius: BorderRadius.circular(JRadius.sm),
                  border: Border.all(color: _invalid.contains('neededBy') ? JColors.danger : JColors.line),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        needed == null
                            ? l10n.feedNeededByPlaceholder
                            : DateFormat.yMMMd(l10n.localeName).format(needed),
                        style: JText.bodyL.copyWith(color: needed == null ? JColors.muted : JColors.ink),
                      ),
                    ),
                    if (needed != null)
                      IconButton(
                        tooltip: l10n.clear,
                        onPressed: on ? () => setState(() => _neededBy = null) : null,
                        icon: const Icon(JIcons.x, size: 20, color: JColors.ink2),
                      )
                    else
                      const Padding(
                        padding: EdgeInsetsDirectional.only(end: JSpace.s12),
                        child: Icon(JIcons.calendarBlank, size: 20, color: JColors.ink2),
                      ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: JSpace.s8),
          Text(l10n.feedNeededByHint, style: JText.bodyM.copyWith(color: JColors.muted)),
          const SizedBox(height: JSpace.s16),
          JTextField(
            label: l10n.feedDetailsLabel,
            placeholder: l10n.feedDetailsPlaceholder,
            helperText: l10n.feedDetailsHint,
            controller: _notes,
            enabled: on,
            maxLines: 3,
            inputFormatters: [LengthLimitingTextInputFormatter(500)],
          ),
        ],
      );
    }

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(
              title: l10n.feedRequestFormTitle,
              cartLabel: l10n.cart,
              onBack: _busy ? () {} : () => popOrHome(context),
            ),
            Expanded(child: body),
            if (!banned && types.value != null)
              Padding(
                padding: EdgeInsets.fromLTRB(
                  JSpace.s16,
                  0,
                  JSpace.s16,
                  JSpace.s16 + MediaQuery.viewPaddingOf(context).bottom,
                ),
                child: JButton(
                  label: l10n.feedPostRequest,
                  expand: true,
                  loading: _busy,
                  onPressed: _ready ? _send : null,
                ),
              ),
          ],
        ),
      ),
    );
  }
}
