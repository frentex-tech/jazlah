import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/complaints/data/complaints_repository.dart';
import 'package:jazlah/features/complaints/domain/complaint.dart';
import 'package:jazlah/features/complaints/presentation/complaint_widgets.dart';
import 'package:jazlah/features/complaints/presentation/complaints_providers.dart';
import 'package:jazlah/features/orders/presentation/order_widgets.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «الإبلاغ عن مشكلة» (CAN-MOB-1 #94, Figma 135-65288; filled 135-65334, error 135-65405, sending 135-65474,
/// not allowed 135-65546): the order, a type, a description and up to [maxComplaintPhotos] photos.
class NewComplaintScreen extends ConsumerStatefulWidget {
  const NewComplaintScreen({required this.orderId, super.key});

  final String orderId;

  @override
  ConsumerState<NewComplaintScreen> createState() => _NewComplaintScreenState();
}

class _NewComplaintScreenState extends ConsumerState<NewComplaintScreen> {
  ComplaintType? _type;
  final _description = TextEditingController();
  final List<String> _photos = [];

  /// One key per content: a retry of the same form after a lost answer files it once; an edit after a failure
  /// gets a new key, since the server refuses a different body under a used key.
  String _key = newIdempotencyKey();
  String? _sent;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _description.addListener(() => setState(() => _invalid = const {}));
  }

  @override
  void dispose() {
    _description.dispose();
    super.dispose();
  }

  /// The description length the API takes (CreateComplaintDto).
  static const minDescription = 10;
  static const maxDescription = 1000;

  /// The API refused a field (VALIDATION_FAILED `details[].field`); cleared on the next edit.
  Set<String> _invalid = const {};

  int get _length => _description.text.trim().length;

  bool get _ready => _type != null && _length >= minDescription && !_busy;

  Future<void> _addPhotos() async {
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
    if (camera == null || !mounted) return;
    try {
      final picked = await ref.read(photoPickerProvider)(camera: camera, max: maxComplaintPhotos - _photos.length);
      if (!mounted) return;
      setState(() => _photos.addAll(picked.take(maxComplaintPhotos - _photos.length)));
    } on Object {
      // A refused permission or a failed picker: say so, the form keeps what it has.
      if (mounted) showJToast(context, message: l10n.complaintPhotoFailed, kind: JToastKind.error);
    }
  }

  Future<void> _send() async {
    final content = [_type!.code, _description.text.trim(), ..._photos].join('\n');
    if (_sent != null && _sent != content) _key = newIdempotencyKey();
    _sent = content;
    setState(() => _busy = true);
    try {
      final c = await ref
          .read(complaintsRepositoryProvider)
          .create(
            orderId: widget.orderId,
            type: _type!,
            description: _description.text,
            photos: [..._photos],
            idempotencyKey: _key,
          );
      // The order page underneath re-reads canComplain, so «الإبلاغ عن مشكلة» goes once the complaint is in.
      ref
        ..invalidate(complaintsProvider)
        ..invalidate(orderDetailProvider(widget.orderId));
      if (mounted) context.pushReplacement(Routes.complaint(c.id));
    } on Object catch (e) {
      if (!mounted) return;
      final error = ApiError.from(e);
      // The order no longer takes a complaint: re-read it (and the list), so neither this screen nor the order
      // page underneath keeps a stale «الإبلاغ عن مشكلة».
      const refused = {'COMPLAINT_WINDOW_CLOSED', 'COMPLAINT_ALREADY_OPEN', 'FEATURE_DISABLED'};
      if (refused.contains(error.code)) {
        ref
          ..invalidate(complaintsProvider)
          ..invalidate(orderDetailProvider(widget.orderId));
      }
      if (error.code == 'FEATURE_DISABLED') {
        showJToast(context, message: AppLocalizations.of(context).featureUnavailable, kind: JToastKind.error);
        popOrHome(context);
      } else if (error.code == 'VALIDATION_FAILED' && error.invalidFields.isNotEmpty) {
        setState(() => _invalid = error.invalidFields);
      } else if (!refused.contains(error.code)) {
        // Closed or already open needs no toast: the re-read order has no canComplain, so the screen says so.
        showJToast(context, message: AppLocalizations.of(context).complaintSendFailed, kind: JToastKind.error);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final detail = ref.watch(orderDetailProvider(widget.orderId));
    final d = detail.value;

    final Widget body;
    if (d != null && !d.canComplain) {
      body = Center(
        child: JEmptyState(
          kind: JEmptyStateKind.denied,
          title: l10n.complaintNotAllowedTitle,
          body: l10n.complaintNotAllowedBody,
          actionLabel: l10n.cancelBackToOrder,
          onAction: () => popOrHome(context),
        ),
      );
    } else if (detail.hasError && d == null) {
      body = Center(
        child: JEmptyState(
          kind: JEmptyStateKind.error,
          title: l10n.orderErrorTitle,
          body: l10n.ordersErrorBody,
          actionLabel: l10n.retry,
          onAction: () => ref.invalidate(orderDetailProvider(widget.orderId)),
        ),
      );
    } else if (d == null) {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: const [
          JSkeletonRow(),
          SizedBox(height: JSpace.s12),
          JSkeletonRow(),
        ],
      );
    } else {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          _OrderCard(order: d.order),
          const SizedBox(height: JSpace.s16),
          Wrap(
            spacing: JSpace.s8,
            runSpacing: JSpace.s8,
            children: [
              for (final t in ComplaintType.values)
                JChip(
                  label: complaintTypeLabel(l10n, t),
                  selected: _type == t,
                  onTap: _busy ? null : () => setState(() => _type = t),
                ),
            ],
          ),
          const SizedBox(height: JSpace.s16),
          Text(l10n.complaintDescription, style: JText.labelM),
          const SizedBox(height: JSpace.s8),
          JTextField(
            controller: _description,
            placeholder: l10n.complaintDescriptionHint,
            maxLines: 4,
            enabled: !_busy,
            inputFormatters: [LengthLimitingTextInputFormatter(maxDescription)],
            helperText: [
              if (_length < minDescription) l10n.complaintDescriptionMin,
              '$_length/$maxDescription',
            ].join(' · '),
            errorText: _invalid.contains('description') ? l10n.complaintDescriptionRange : null,
          ),
          const SizedBox(height: JSpace.s16),
          Text(l10n.complaintPhotos(maxComplaintPhotos), style: JText.labelM),
          const SizedBox(height: JSpace.s8),
          Wrap(
            spacing: JSpace.s8,
            runSpacing: JSpace.s8,
            children: [
              for (final (i, p) in _photos.indexed)
                Stack(
                  children: [
                    ComplaintPhoto(p),
                    PositionedDirectional(
                      top: 4,
                      end: 4,
                      child: Semantics(
                        button: true,
                        label: l10n.complaintRemovePhoto,
                        child: GestureDetector(
                          onTap: _busy ? null : () => setState(() => _photos.removeAt(i)),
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
              if (_photos.length < maxComplaintPhotos)
                Semantics(
                  button: true,
                  label: l10n.complaintAddPhoto,
                  child: GestureDetector(
                    onTap: _busy ? null : _addPhotos,
                    child: Container(
                      width: 88,
                      height: 88,
                      decoration: BoxDecoration(
                        color: JColors.paper,
                        borderRadius: BorderRadius.circular(JRadius.sm),
                        border: Border.all(color: JColors.line),
                      ),
                      child: const Icon(JIcons.camera, size: 24, color: JColors.ink2),
                    ),
                  ),
                ),
            ],
          ),
        ],
      );
    }

    final allowed = d != null && d.canComplain;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(
              title: l10n.complaintNewTitle,
              cartLabel: l10n.cart,
              onBack: _busy ? () {} : () => popOrHome(context),
            ),
            Expanded(child: body),
            if (allowed)
              Padding(
                padding: EdgeInsets.fromLTRB(
                  JSpace.s16,
                  0,
                  JSpace.s16,
                  JSpace.s16 + MediaQuery.viewPaddingOf(context).bottom,
                ),
                child: JButton(
                  label: l10n.complaintSend,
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

/// The order the complaint is about: its picture, number and store, items and when it arrived.
class _OrderCard extends StatelessWidget {
  const _OrderCard({required this.order});

  final Order order;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final image = order.items.map((i) => i.image).whereType<String>().firstOrNull ?? order.imageUrl;
    return CartCard(
      gap: 0,
      children: [
        Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(JRadius.sm),
              child: SizedBox(width: 56, height: 56, child: CatalogImage(image)),
            ),
            const SizedBox(width: JSpace.s12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${l10n.ordersNumber(order.number)} · ${order.vendorName.of(lang)}', style: JText.labelM),
                  const SizedBox(height: JSpace.s4),
                  Text(
                    orderItemsText(context, order),
                    style: JText.bodyM.copyWith(color: JColors.ink2),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
          ],
        ),
      ],
    );
  }
}
