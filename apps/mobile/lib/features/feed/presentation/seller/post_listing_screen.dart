import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/complaints/presentation/complaint_widgets.dart';
import 'package:jazlah/features/complaints/presentation/complaints_providers.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_format.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/location/presentation/location_providers.dart';
import 'package:jazlah/features/location/presentation/map_picker_screen.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «38.00» / «٣٨٫٥» → halalas; null when it isn't a riyal amount with at most 2 decimals.
int? feedParseHalalas(String input) {
  final s = String.fromCharCodes(
    input
        .trim()
        .replaceAll('٫', '.')
        .runes
        .map(
          (c) => c >= 0x660 && c <= 0x669 ? c - 0x630 : (c >= 0x6F0 && c <= 0x6F9 ? c - 0x6C0 : c),
        ),
  );
  final m = RegExp(r'^(\d{1,9})(?:\.(\d{1,2}))?$').firstMatch(s);
  if (m == null) return null;
  return int.parse(m[1]!) * 100 + int.parse((m[2] ?? '').padRight(2, '0'));
}

/// The camera / gallery sheet, then up to [max] compressed images (the complaints picker); null when cancelled
/// or failed (a toast says so).
Future<List<String>?> pickFeedPhotos(BuildContext context, WidgetRef ref, {required int max}) async {
  final l10n = AppLocalizations.of(context);
  final camera = await showJBottomSheet<bool>(
    context,
    title: l10n.complaintAddPhoto,
    builder: (context) => Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        JButton(
          label: l10n.complaintFromCamera,
          variant: JButtonVariant.secondary,
          onPressed: () => Navigator.pop(context, true),
        ),
        const SizedBox(height: JSpace.s12),
        JButton(
          label: l10n.complaintFromGallery,
          variant: JButtonVariant.secondary,
          onPressed: () => Navigator.pop(context, false),
        ),
      ],
    ),
  );
  if (camera == null || !context.mounted) return null;
  try {
    return (await ref.read(photoPickerProvider)(camera: camera, max: max)).take(max).toList();
  } on Object {
    if (context.mounted) showJToast(context, message: l10n.complaintPhotoFailed, kind: JToastKind.error);
    return null;
  }
}

/// Figma field group: Label/M ink, then the control, then a danger line once the form was sent.
class FeedFieldGroup extends StatelessWidget {
  const FeedFieldGroup({required this.label, required this.child, super.key, this.error});

  final String label;
  final Widget child;
  final String? error;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    spacing: JSpace.s8,
    children: [
      Text(label, style: JText.labelM),
      child,
      if (error != null) Text(error!, style: JText.bodyM.copyWith(color: JColors.danger)),
    ],
  );
}

/// Chips in a wrap, gap 8, packed to the end edge as Figma draws them (131-51364, 131-51841; like the request form).
Widget feedChips(List<JChip> chips) =>
    Wrap(spacing: JSpace.s8, runSpacing: JSpace.s8, alignment: WrapAlignment.end, children: chips);

/// The city of a form (D-3): a chip from `/public/feed/cities`, or «مدينة أخرى» and free text (2–50 characters
/// after trim, as the API checks).
class FeedCityPick {
  String? chip;
  bool other = false;
  final text = TextEditingController();

  String? get value => other ? text.text.trim() : chip;

  bool get valid => (value?.length ?? 0) >= 2 && value!.length <= 50;

  /// Null when [valid]; else «اختر المدينة», or the 2–50 message for the free text.
  String? error(AppLocalizations l10n) => valid ? null : (other ? l10n.feedCityInvalid : l10n.feedCityRequired);

  /// A saved or map-picked city: its chip, or «مدينة أخرى» with the name when it isn't in [cities].
  void set(String? city, List<String> cities) {
    if (city == null || city.trim().isEmpty) return;
    other = !cities.contains(city);
    chip = other ? null : city;
    if (other) text.text = city;
  }

  /// The city chips, then «مدينة أخرى». [onEdit] runs the change (in setState); null disables them.
  List<JChip> chips(AppLocalizations l10n, List<String> cities, void Function(VoidCallback change)? onEdit) => [
    for (final c in cities)
      JChip(
        label: c,
        selected: !other && chip == c,
        onTap: onEdit == null
            ? null
            : () => onEdit(() {
                chip = c;
                other = false;
              }),
      ),
    JChip(label: l10n.feedCityOther, selected: other, onTap: onEdit == null ? null : () => onEdit(() => other = true)),
  ];

  /// The «اسم المدينة» field shown under the chips while [other].
  Widget field(AppLocalizations l10n, {String? error, bool enabled = true, ValueChanged<String>? onChanged}) =>
      JTextField(
        controller: text,
        label: l10n.feedCityOtherLabel,
        errorText: error,
        enabled: enabled,
        inputFormatters: [LengthLimitingTextInputFormatter(50)],
        onChanged: onChanged,
      );

  /// The post / apply city group; [error] goes under the text while [other], else under the chips.
  Widget group(
    AppLocalizations l10n,
    List<String> cities, {
    required void Function(VoidCallback) onEdit,
    String? error,
  }) => FeedFieldGroup(
    label: l10n.feedCityLabel,
    error: other ? null : error,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: JSpace.s8,
      children: [
        feedChips(chips(l10n, cities, onEdit)),
        if (other) field(l10n, error: error, onChanged: (_) => onEdit(() {})),
      ],
    ),
  );

  void dispose() => text.dispose();
}

/// The header of the seller screens: Figma's cart circle is at opacity 0, a placeholder keeping the title centred.
Widget feedPageHeader(BuildContext context, String title, {VoidCallback? onBack}) => JAppHeader.page(
  title: title,
  cartLabel: AppLocalizations.of(context).cart,
  onBack: onBack ?? () => popOrHome(context),
  trailing: const SizedBox(width: 44, height: 44),
);

/// Asks before leaving a feed form with unsaved changes.
Future<bool> confirmDiscardFeedForm(BuildContext context) async {
  final l10n = AppLocalizations.of(context);
  return await showJDialog(
        context,
        title: l10n.feedDiscardTitle,
        body: l10n.feedDiscardBody,
        confirmLabel: l10n.feedDiscardConfirm,
        cancelLabel: l10n.cancel,
        type: JDialogType.destructive,
      ) ??
      false;
}

/// Moderation's ban (moderation.md §5.1): `feedBanned`, or `sellerStatus` reading `banned`.
bool feedBannedMe(FeedMe m) => m.feedBanned || m.sellerStatus == FeedSellerStatus.banned;

/// Has listings to show: the `/feed/me` counts.
bool feedHasListings(FeedMe m) {
  final c = m.listingCounts;
  return c.active + c.paused + c.expired + c.removed > 0;
}

/// The gate panels of the seller screens: not a seller (Figma 131-51424, 131-52367), pending (131-51921), rejected
/// (131-51941), banned (131-51961), or a banned ex-seller's suspension (no «لا يمكنك التسجيل كبائع» for him).
/// [onApplyAgain] is the rejected panel's «تعديل الطلب»; else it opens the application screen.
Widget feedSellerGate(BuildContext context, FeedMe? me, {required String deniedBody, VoidCallback? onApplyAgain}) {
  final l10n = AppLocalizations.of(context);
  if (me != null && feedBannedMe(me) && me.isSeller) {
    return JEmptyState(
      kind: JEmptyStateKind.denied,
      title: l10n.feedSellerBannedTitle,
      body: l10n.feedSellerBannedBody,
      actionLabel: l10n.orderContactSupport,
      onAction: () => context.push(Routes.support),
    );
  }
  if (me != null && feedBannedMe(me)) {
    return JEmptyState(
      kind: JEmptyStateKind.denied,
      title: l10n.feedBannedTitle,
      body: l10n.feedBannedBody,
      actionLabel: l10n.orderContactSupport,
      onAction: () => context.push(Routes.support),
    );
  }
  if (me?.sellerStatus == FeedSellerStatus.pending) {
    return JEmptyState(
      kind: JEmptyStateKind.pending,
      title: l10n.feedPendingTitle,
      body: l10n.feedPendingBody,
      actionLabel: l10n.feedBackToMarket,
      onAction: () => context.go(Routes.feed),
    );
  }
  if (me?.sellerStatus == FeedSellerStatus.rejected) {
    final a = me?.application;
    final reason = a?.rejectionReasonCode;
    final note = a?.rejectionNote;
    return JEmptyState(
      kind: JEmptyStateKind.rejected,
      title: l10n.feedRejectedTitle,
      body: [
        if (reason != null) l10n.feedRejectReason(feedRejectionLabel(l10n, reason)),
        if (note != null && note.isNotEmpty) note,
        l10n.feedRejectedNext,
      ].join('\n'),
      actionLabel: l10n.feedApplyAgain,
      onAction: onApplyAgain ?? () => context.push('${Routes.feedSellerApply}?edit=1'),
    );
  }
  return JEmptyState(
    kind: JEmptyStateKind.denied,
    title: l10n.feedNotSellerTitle,
    body: deniedBody,
    actionLabel: l10n.feedApply,
    onAction: () => context.push(Routes.feedSellerApply),
  );
}

typedef _Photo = ({String src, String? mediaId});

/// «نشر إعلان» (Figma 131-51364 default, 131-51384 error, 131-51404 posting, 131-51424 not a seller) and
/// «تعديل الإعلان» (131-51654, saving 131-51674) when [editId] is set. Fields and limits: feed.md §4.4.
class PostListingScreen extends ConsumerStatefulWidget {
  const PostListingScreen({this.editId, super.key});

  /// Null posts a new listing; else edits this one.
  final String? editId;

  @override
  ConsumerState<PostListingScreen> createState() => _PostListingScreenState();
}

class _PostListingScreenState extends ConsumerState<PostListingScreen> {
  static const maxPhotos = 5;

  final _title = TextEditingController();
  final _description = TextEditingController();
  final _quantity = TextEditingController();
  final _minOrder = TextEditingController();
  final _weight = TextEditingController();
  final _price = TextEditingController();
  final _deliveryNotes = TextEditingController();
  final List<_Photo> _photos = [];
  String? _typeId;
  FeedType? _ownType;
  FeedUnit? _unit;
  final _city = FeedCityPick();
  GeoPoint? _point;
  String? _place;
  bool _delivery = false;
  bool _filled = false;
  bool _submitted = false;
  bool _busy = false;
  bool _saved = false;
  String _initialSnapshot = '';

  /// Fields the API refused (VALIDATION_FAILED); cleared on the next edit.
  Set<String> _invalid = const {};

  /// One key per draft: a retry after a lost answer posts once, a changed draft gets a new key.
  String _key = newIdempotencyKey();
  FeedListingDraft? _sent;

  bool get _editing => widget.editId != null;

  @override
  void initState() {
    super.initState();
    if (!_editing) {
      final here = ref.read(selectedLocationProvider);
      _point = here?.point;
      _place = here?.line;
    }
    _initialSnapshot = _snapshot();
  }

  String _snapshot() => [
    _photos.map((p) => '${p.src}|${p.mediaId ?? ''}').join(','),
    _typeId ?? '',
    _title.text,
    _description.text,
    _quantity.text,
    _minOrder.text,
    _unit?.name ?? '',
    _weight.text,
    _price.text,
    _city.value ?? '',
    _city.text.text,
    _point?.latitude.toString() ?? '',
    _point?.longitude.toString() ?? '',
    _delivery.toString(),
    _deliveryNotes.text,
  ].join('\u001f');

  bool get _dirty => !_saved && (!_editing || _filled) && _snapshot() != _initialSnapshot;

  Future<void> _handleBack() async {
    if (_busy) return;
    if (_dirty && !await confirmDiscardFeedForm(context)) return;
    if (!mounted) return;
    _saved = true;
    popOrHome(context);
  }

  @override
  void dispose() {
    for (final c in [_title, _description, _quantity, _minOrder, _weight, _price, _deliveryNotes]) {
      c.dispose();
    }
    _city.dispose();
    super.dispose();
  }

  void _fill(FeedListing l, List<String> cities) {
    _filled = true;
    _photos.addAll([for (final i in l.images) (src: i.url, mediaId: i.mediaId)]);
    _typeId = l.type.id;
    _ownType = l.type;
    _title.text = l.title;
    _description.text = l.description ?? '';
    _quantity.text = '${l.quantity}';
    _minOrder.text = l.minOrderQuantity?.toString() ?? '';
    _unit = l.unit;
    _weight.text = l.unitWeightKg?.toString() ?? '';
    // formatHalalas groups thousands («1,850.00»), which feedParseHalalas refuses.
    _price.text = formatHalalas(l.priceHalalasPerUnit).replaceAll(',', '');
    _city.set(l.city, cities);
    _point = l.location;
    _place = l.city;
    _delivery = l.deliveryAvailable;
    _deliveryNotes.text = l.deliveryNotes ?? '';
    _initialSnapshot = _snapshot();
  }

  void _edit(VoidCallback change) => setState(() {
    change();
    _invalid = const {};
  });

  int? _int(TextEditingController c) => int.tryParse(c.text.trim());

  /// The message for a field the API named.
  String? _fieldText(AppLocalizations l10n, String field) => switch (field) {
    'imageMediaIds' => l10n.feedPhotosRequired,
    'typeId' => l10n.feedTypeRequired,
    'title' => l10n.feedTitleInvalid,
    'quantity' => l10n.feedQuantityInvalid,
    'minOrderQuantity' => l10n.feedMinOrderInvalid,
    'unit' => l10n.feedUnitRequired,
    'unitWeightKg' => l10n.feedUnitWeightInvalid,
    'priceHalalasPerUnit' => l10n.feedPriceInvalid,
    'city' => l10n.feedCityRequired,
    'location' => l10n.feedLocationRequired,
    _ => null,
  };

  /// Local checks (feed.md §4.4), by API field name.
  Map<String, String> _errors(AppLocalizations l10n) {
    final title = _title.text.trim().length;
    final quantity = _int(_quantity);
    final minOrder = _int(_minOrder);
    final weight = _int(_weight);
    final price = feedParseHalalas(_price.text);
    return {
      if (_photos.isEmpty) 'imageMediaIds': l10n.feedPhotosRequired,
      if (_typeId == null) 'typeId': l10n.feedTypeRequired,
      if (title < 3 || title > 80) 'title': l10n.feedTitleInvalid,
      if (_quantity.text.trim().isEmpty)
        'quantity': l10n.feedQuantityRequired
      else if (quantity == null || quantity < 1 || quantity > 1000000)
        'quantity': l10n.feedQuantityInvalid,
      if (_minOrder.text.trim().isNotEmpty && (minOrder == null || minOrder < 1 || minOrder > (quantity ?? 0)))
        'minOrderQuantity': l10n.feedMinOrderInvalid,
      if (_unit == null) 'unit': l10n.feedUnitRequired,
      if ((_unit?.hasWeight ?? false) &&
          _weight.text.trim().isNotEmpty &&
          (weight == null || weight < 1 || weight > 2000))
        'unitWeightKg': l10n.feedUnitWeightInvalid,
      if (_price.text.trim().isEmpty)
        'priceHalalasPerUnit': l10n.feedPriceRequired
      else if (price == null || price < 1 || price > 100000000)
        'priceHalalasPerUnit': l10n.feedPriceInvalid,
      'city': ?_city.error(l10n),
      if (_point == null) 'location': l10n.feedLocationRequired,
    };
  }

  Future<void> _addPhotos() async {
    final picked = await pickFeedPhotos(context, ref, max: maxPhotos - _photos.length);
    if (picked == null || !mounted) return;
    _edit(() => _photos.addAll([for (final p in picked.take(maxPhotos - _photos.length)) (src: p, mediaId: null)]));
  }

  Future<void> _pickLocation(List<String> cities) async {
    final l10n = AppLocalizations.of(context);
    // P4M-7: feed wording and no delivery-coverage check (feed.md D-3); pushed here since the address route takes
    // only a point.
    final place = await Navigator.of(context).push<PickedPlace>(
      MaterialPageRoute(
        builder: (_) => MapPickerScreen(
          initial: _point,
          title: l10n.feedLocationLabel,
          pinLabel: l10n.feedLocationLabel,
          checkCoverage: false,
          permissionTitle: l10n.feedLocPermTitle,
          permissionBody: l10n.feedLocPermBody,
        ),
      ),
    );
    if (place == null || !mounted) return;
    final line = place.address.line(AppLocalizations.of(context).listSeparator);
    _edit(() {
      _point = place.point;
      _place = line.isNotEmpty ? line : place.address.city;
      _city.set(place.address.city, cities);
    });
  }

  Future<void> _submit() async {
    final l10n = AppLocalizations.of(context);
    setState(() => _submitted = true);
    if (_errors(l10n).isNotEmpty) return;
    setState(() => _busy = true);
    final repo = ref.read(feedRepositoryProvider);
    final container = ProviderScope.containerOf(context, listen: false);
    try {
      for (final (i, p) in _photos.indexed) {
        if (p.mediaId == null) _photos[i] = (src: p.src, mediaId: await repo.uploadListingImage(p.src));
      }
      final unit = _unit!;
      final draft = FeedListingDraft(
        typeId: _typeId!,
        title: _title.text.trim(),
        description: _description.text.trim().isEmpty ? null : _description.text.trim(),
        quantity: _int(_quantity)!,
        minOrderQuantity: _int(_minOrder),
        unit: unit,
        unitWeightKg: unit.hasWeight ? _int(_weight) : null,
        priceHalalasPerUnit: feedParseHalalas(_price.text)!,
        city: _city.value!,
        location: _point!,
        imageMediaIds: [for (final p in _photos) p.mediaId!],
        deliveryAvailable: _delivery,
        deliveryNotes: _delivery && _deliveryNotes.text.trim().isNotEmpty ? _deliveryNotes.text.trim() : null,
      );
      final id = widget.editId;
      if (id == null) {
        if (_sent != null && _sent != draft) _key = newIdempotencyKey();
        _sent = draft;
        await repo.createListing(draft, idempotencyKey: _key);
      } else {
        await repo.updateListing(id, draft);
      }
      invalidateFeedReadsIn(container);
      if (!mounted) return;
      _saved = true;
      showJToast(context, message: id == null ? l10n.feedListingPublished : l10n.feedChangesSaved);
      context.go(Routes.myFeedListings);
    } on Object catch (e) {
      if (!mounted) return;
      final error = ApiError.from(e);
      final fields = error.invalidFields.where((f) => _fieldText(l10n, f) != null).toSet();
      if (error.code == 'VALIDATION_FAILED' && fields.isNotEmpty) {
        setState(() => _invalid = fields);
        return;
      }
      if (error.code == 'FEED_TYPE_HIDDEN') {
        ref.invalidate(feedTypesProvider);
        setState(() => _typeId = null);
      }
      // Not (or no longer) a seller: the re-read status shows the panel.
      if (error.code == 'FEED_SELLER_REQUIRED' || error.code == 'FEED_BANNED') ref.invalidate(feedMeProvider);
      final details = error.details;
      final message = switch (error.code) {
        'FEED_LISTING_LIMIT' => l10n.feedErrListingLimit(
          (details is Map ? details['max'] as int? : null) ?? ref.read(feedMeProvider).value?.maxActiveListings ?? 0,
        ),
        'FEED_TYPE_HIDDEN' => l10n.feedErrTypeHidden,
        'FEED_BANNED' => l10n.feedErrBanned,
        _ => errorText(context, e),
      };
      showJToast(context, message: message, kind: JToastKind.error);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final me = ref.watch(feedMeProvider);
    final types = ref.watch(feedTypesProvider);
    final cities = ref.watch(feedCitiesProvider);
    final listing = _editing ? ref.watch(myFeedListingProvider(widget.editId!)) : null;
    if (listing?.value case final m? when !_filled && cities.hasValue) _fill(m.listing, cities.value!);
    final editable = listing?.value?.allowedActions.contains(FeedListingAction.edit) ?? true;

    void retry() => ref
      ..invalidate(feedMeProvider)
      ..invalidate(feedTypesProvider)
      ..invalidate(feedCitiesProvider)
      ..invalidate(myFeedListingProvider);

    final failed = [me, types, cities, ?listing].where((a) => a.hasError && !a.hasValue).firstOrNull;
    final Widget body;
    if (me.value case final m? when !m.isSeller || feedBannedMe(m)) {
      body = Center(
        child: SingleChildScrollView(child: feedSellerGate(context, m, deniedBody: l10n.feedNotSellerPostBody)),
      );
    } else if (failed != null) {
      body = Center(
        child: SingleChildScrollView(
          child: CatalogErrorPanel(
            error: failed.error!,
            title: l10n.feedFormErrorTitle,
            body: l10n.errorGeneric,
            onRetry: retry,
          ),
        ),
      );
    } else if (!editable) {
      // Removed, deleted or otherwise not editable (allowedActions): no form to fail on save.
      final status = listing!.value!.listing.status;
      final gone = status == FeedListingStatus.removed || status == FeedListingStatus.deleted;
      body = Center(
        child: SingleChildScrollView(
          child: JEmptyState(
            kind: JEmptyStateKind.removed,
            title: gone ? l10n.feedListingRemovedTitle : l10n.feedListingUnavailableTitle,
            body: switch (status) {
              // P4M-12: an admin removal, not the seller's own delete.
              FeedListingStatus.removed => l10n.feedListingAdminRemovedBody,
              FeedListingStatus.deleted => l10n.feedListingRemovedBody,
              _ => l10n.feedListingUnavailableBody,
            },
            actionLabel: l10n.back,
            onAction: () => popOrHome(context),
          ),
        ),
      );
    } else if (!me.hasValue || !types.hasValue || !cities.hasValue || (listing != null && !listing.hasValue)) {
      body = const Center(child: CircularProgressIndicator(color: JColors.ember));
    } else {
      body = AbsorbPointer(absorbing: _busy, child: _form(context, types.value!, cities.value!));
    }

    return PopScope(
      canPop: !_busy && !_dirty,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !_busy) unawaited(_handleBack());
      },
      child: Scaffold(
        body: SafeArea(
          bottom: false,
          child: Column(
            children: [
              feedPageHeader(
                context,
                _editing ? l10n.feedEditTitle : l10n.feedPostTitle,
                onBack: _busy ? () {} : () => unawaited(_handleBack()),
              ),
              Expanded(child: body),
            ],
          ),
        ),
      ),
    );
  }

  Widget _form(BuildContext context, List<FeedType> types, List<String> cities) {
    final l10n = AppLocalizations.of(context);
    final lang = l10n.localeName;
    final errors = _errors(l10n);
    String? error(String field) =>
        (_submitted ? errors[field] : null) ?? (_invalid.contains(field) ? _fieldText(l10n, field) : null);
    final own = _ownType;
    final typeChips = [...types, if (own != null && !types.any((t) => t.id == own.id)) own];
    const digits = [JDigitsFormatter(7)];

    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(
        JSpace.s16,
        JSpace.s16,
        JSpace.s16,
        JSpace.s16 + MediaQuery.viewPaddingOf(context).bottom,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: JSpace.s16,
        children: [
          FeedFieldGroup(
            label: l10n.feedPhotosLabel(maxPhotos),
            error: error('imageMediaIds'),
            // Figma lays the row out left to right: the add tile at the left, the photos running off the right edge.
            child: Directionality(
              textDirection: TextDirection.ltr,
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  spacing: JSpace.s8,
                  children: [
                    if (_photos.length < maxPhotos) JUploadTile(label: l10n.feedAddPhoto, onTap: _addPhotos),
                    for (final (i, p) in _photos.indexed)
                      Stack(
                        children: [
                          ComplaintPhoto(p.src, width: 100, height: 100),
                          if (!_busy)
                            Positioned(
                              top: 4,
                              right: 4,
                              child: Semantics(
                                button: true,
                                label: l10n.complaintRemovePhoto,
                                child: GestureDetector(
                                  onTap: () => _edit(() => _photos.removeAt(i)),
                                  child: Container(
                                    width: 24,
                                    height: 24,
                                    decoration: const BoxDecoration(color: JColors.paper, shape: BoxShape.circle),
                                    child: const Icon(JIcons.x, size: 14, color: JColors.ink),
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                  ],
                ),
              ),
            ),
          ),
          FeedFieldGroup(
            label: l10n.feedTypeLabel,
            error: error('typeId'),
            child: feedChips([
              for (final t in typeChips)
                JChip(label: t.name.of(lang), selected: _typeId == t.id, onTap: () => _edit(() => _typeId = t.id)),
            ]),
          ),
          JTextField(
            controller: _title,
            label: l10n.feedTitleLabel,
            placeholder: l10n.feedTitlePlaceholder,
            helperText: l10n.feedTitleHint,
            errorText: error('title'),
            inputFormatters: [LengthLimitingTextInputFormatter(80)],
            onChanged: (_) => _edit(() {}),
          ),
          JTextField(
            controller: _description,
            label: l10n.feedDescriptionLabel,
            placeholder: l10n.feedDescriptionPlaceholder,
            maxLines: 3,
            inputFormatters: [LengthLimitingTextInputFormatter(1000)],
            onChanged: (_) => _edit(() {}),
          ),
          JTextField(
            controller: _quantity,
            label: l10n.feedAvailableQuantity,
            placeholder: l10n.feedQuantityPlaceholder,
            helperText: l10n.feedQuantityHint,
            errorText: error('quantity'),
            keyboardType: TextInputType.number,
            inputFormatters: digits,
            onChanged: (_) => _edit(() {}),
          ),
          JTextField(
            controller: _minOrder,
            label: l10n.feedMinOrderLabel,
            placeholder: l10n.feedMinOrderPlaceholder,
            errorText: error('minOrderQuantity'),
            keyboardType: TextInputType.number,
            inputFormatters: digits,
            onChanged: (_) => _edit(() {}),
          ),
          FeedFieldGroup(
            label: l10n.feedUnitLabel,
            error: error('unit'),
            child: feedChips([
              for (final u in FeedUnit.values.where((u) => u != FeedUnit.unknown))
                JChip(label: feedUnitLabel(l10n, u), selected: _unit == u, onTap: () => _edit(() => _unit = u)),
            ]),
          ),
          if (_unit?.hasWeight ?? false)
            JTextField(
              controller: _weight,
              label: l10n.feedUnitWeightLabel,
              placeholder: l10n.feedUnitWeightPlaceholder,
              helperText: l10n.feedUnitWeightHint,
              errorText: error('unitWeightKg'),
              keyboardType: TextInputType.number,
              inputFormatters: const [JDigitsFormatter(4)],
              onChanged: (_) => _edit(() {}),
            ),
          JTextField(
            controller: _price,
            label: l10n.feedPriceLabel,
            placeholder: l10n.feedPricePlaceholder,
            helperText: l10n.feedPriceHint,
            errorText: error('priceHalalasPerUnit'),
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            inputFormatters: [
              FilteringTextInputFormatter.allow(RegExp('[0-9٠-٩۰-۹.٫]')),
              LengthLimitingTextInputFormatter(12),
            ],
            onChanged: (_) => _edit(() {}),
          ),
          _city.group(l10n, cities, onEdit: _edit, error: error('city')),
          FeedFieldGroup(
            label: l10n.feedLocationLabel,
            error: error('location'),
            child: _LocationRow(
              text: _point == null
                  ? null
                  : (_place?.isNotEmpty ?? false ? _place! : _city.value ?? l10n.feedLocationLabel),
              placeholder: l10n.feedLocationPick,
              onTap: () => _pickLocation(cities),
            ),
          ),
          // Figma 131-51364: the delivery switch sits at the end edge.
          Align(
            alignment: AlignmentDirectional.centerEnd,
            child: JSwitch(
              checked: _delivery,
              label: l10n.feedOffersDelivery,
              onChanged: (v) => _edit(() => _delivery = v),
            ),
          ),
          if (_delivery)
            JTextField(
              controller: _deliveryNotes,
              label: l10n.feedDeliveryNotesLabel,
              placeholder: l10n.feedDeliveryNotesPlaceholder,
              inputFormatters: [LengthLimitingTextInputFormatter(200)],
              onChanged: (_) => _edit(() {}),
            ),
          JButton(
            label: _editing ? l10n.feedSaveChanges : l10n.feedPublish,
            expand: true,
            loading: _busy,
            onPressed: !_submitted || (errors.isEmpty && _invalid.isEmpty) ? _submit : null,
          ),
        ],
      ),
    );
  }
}

/// The location box (Input look): a map pin and the chosen place, or the muted «حدّد الموقع على الخريطة».
class _LocationRow extends StatelessWidget {
  const _LocationRow({required this.text, required this.placeholder, required this.onTap});

  final String? text;
  final String placeholder;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minHeight: 52),
        padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
        decoration: jFieldDecoration(),
        child: Row(
          spacing: JSpace.s8,
          children: [
            const Icon(JIcons.mapPin, size: 20, color: JColors.ink2),
            Expanded(
              child: Text(
                text ?? placeholder,
                style: JText.bodyL.copyWith(color: text == null ? JColors.muted : JColors.ink),
              ),
            ),
            const Icon(JIcons.caretLeft, size: 16, color: JColors.ink2),
          ],
        ),
      ),
    ),
  );
}
