import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/seller/post_listing_screen.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «التسجيل كبائع» (Figma 131-51841 default, 131-51861 filled, 131-51881 error, 131-51901 sending, 131-51921
/// pending, 131-51941 rejected, 131-51961 banned). The state comes from `feedMe.sellerStatus` (feed.md §2.1); the CR
/// number and photo are optional (manager), the photo an image only.
class SellerApplyScreen extends ConsumerStatefulWidget {
  const SellerApplyScreen({this.edit = false, super.key});

  /// From another screen's «تعديل الطلب»: open the filled form at once, not the rejected panel again.
  final bool edit;

  @override
  ConsumerState<SellerApplyScreen> createState() => _SellerApplyScreenState();
}

class _SellerApplyScreenState extends ConsumerState<SellerApplyScreen> {
  final _name = TextEditingController();
  final _cr = TextEditingController();
  final _notes = TextEditingController();
  final _city = FeedCityPick();

  /// The rejected application's city, set on the chips once the city list is read.
  String? _againCity;
  bool _editOpened = false;
  final Set<String> _typeIds = {};
  ({String path, String name, String size})? _doc;
  String? _docMediaId;
  bool _submitted = false;
  bool _busy = false;
  bool _saved = false;
  String _initialSnapshot = '';

  /// «تعديل الطلب» on the rejected panel: the form, filled from the rejected application (all but the photo:
  /// `/feed/me` gives only its media id, nothing to show, and the panel asks for a clearer one).
  bool _reapply = false;
  bool _redirected = false;

  @override
  void initState() {
    super.initState();
    _initialSnapshot = _snapshot();
  }

  String _snapshot() => [
    _name.text,
    _cr.text,
    _notes.text,
    _city.value ?? '',
    _city.text.text,
    ([..._typeIds]..sort()).join(','),
    _doc?.path ?? '',
  ].join('\u001f');

  bool _isDirty(FeedMe? m) {
    if (_saved || m == null || feedBannedMe(m)) return false;
    final showingForm =
        m.sellerStatus == FeedSellerStatus.none || (_reapply && m.sellerStatus == FeedSellerStatus.rejected);
    return showingForm && _snapshot() != _initialSnapshot;
  }

  Future<void> _handleBack(FeedMe? m) async {
    if (_busy) return;
    if (_isDirty(m) && !await confirmDiscardFeedForm(context)) return;
    if (!mounted) return;
    _saved = true;
    popOrHome(context);
  }

  @override
  void dispose() {
    for (final c in [_name, _cr, _notes]) {
      c.dispose();
    }
    _city.dispose();
    super.dispose();
  }

  void _again(FeedSellerApplication a) => setState(() {
    _reapply = true;
    _name.text = a.businessName;
    _cr.text = a.crNumber ?? '';
    _notes.text = a.notes ?? '';
    _againCity = a.city;
    _typeIds
      ..clear()
      ..addAll(a.types.map((t) => t.id));
    _initialSnapshot = _snapshot();
  });

  Map<String, String> _errors(AppLocalizations l10n) {
    final cr = _cr.text.trim();
    return {
      if (_name.text.trim().length < 2) 'businessName': l10n.feedBusinessNameRequired,
      // Optional: checked only once something is typed.
      if (cr.isNotEmpty && !RegExp(r'^\d{10}$').hasMatch(cr)) 'crNumber': l10n.feedCrInvalid,
      'city': ?_city.error(l10n),
      if (_typeIds.isEmpty) 'typeIds': l10n.feedSellerTypesRequired,
    };
  }

  Future<void> _pickDoc() async {
    final picked = await pickFeedPhotos(context, ref, max: 1);
    final path = picked?.firstOrNull;
    if (path == null || !mounted) return;
    int bytes;
    try {
      bytes = File(path).lengthSync();
    } on Object {
      bytes = 0;
    }
    setState(() {
      _doc = (path: path, name: path.split('/').last, size: (bytes / (1024 * 1024)).toStringAsFixed(1));
      _docMediaId = null;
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
      final doc = _doc;
      if (doc != null) _docMediaId ??= await repo.uploadSellerDocument(doc.path);
      final cr = _cr.text.trim();
      final notes = _notes.text.trim();
      await repo.apply(
        FeedApplicationDraft(
          businessName: _name.text.trim(),
          crNumber: cr.isEmpty ? null : cr,
          city: _city.value!,
          typeIds: [..._typeIds],
          documentMediaId: doc == null ? null : _docMediaId,
          notes: notes.isEmpty ? null : notes,
        ),
      );
      // The re-read status shows «قيد المراجعة».
      invalidateFeedReadsIn(container);
      if (!mounted) return;
      _saved = true;
      setState(() => _reapply = false);
    } on Object catch (e) {
      if (!mounted) return;
      final error = ApiError.from(e);
      // Already a seller, banned or the type list changed: re-read so the screen shows the real state.
      if (const {'FEED_ALREADY_SELLER', 'FEED_BANNED'}.contains(error.code)) ref.invalidate(feedMeProvider);
      if (error.code == 'FEED_TYPE_HIDDEN') {
        ref.invalidate(feedTypesProvider);
        setState(_typeIds.clear);
      }
      final message = switch (error.code) {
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
    final m = me.value;

    Widget panel(Widget child) => Center(child: SingleChildScrollView(child: child));
    final Widget body;
    if (me.hasError && m == null) {
      body = panel(
        CatalogErrorPanel(
          error: me.error!,
          title: l10n.feedFormErrorTitle,
          body: l10n.errorGeneric,
          onRetry: () => ref.invalidate(feedMeProvider),
        ),
      );
    } else if (m == null) {
      body = const Center(child: CircularProgressIndicator(color: JColors.ember));
    } else {
      switch (m.sellerStatus) {
        case FeedSellerStatus.banned:
          body = panel(feedSellerGate(context, m, deniedBody: ''));
        case FeedSellerStatus.approved:
          // Already a seller: their listings instead.
          if (!_redirected) {
            _redirected = true;
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) context.go(Routes.myFeedListings);
            });
          }
          body = const SizedBox.shrink();
        case FeedSellerStatus.pending:
          body = panel(feedSellerGate(context, m, deniedBody: ''));
        case FeedSellerStatus.rejected when !_reapply:
          final a = m.application;
          if (widget.edit && !_editOpened) {
            _editOpened = true;
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (!mounted) return;
              a == null ? setState(() => _reapply = true) : _again(a);
            });
          }
          body = panel(
            feedSellerGate(
              context,
              m,
              deniedBody: '',
              onApplyAgain: a == null ? () => setState(() => _reapply = true) : () => _again(a),
            ),
          );
        case _:
          final types = ref.watch(feedTypesProvider);
          final cities = ref.watch(feedCitiesProvider);
          final failed = [types, cities].where((a) => a.hasError && !a.hasValue).firstOrNull;
          if (failed != null) {
            body = panel(
              CatalogErrorPanel(
                error: failed.error!,
                title: l10n.feedFormErrorTitle,
                body: l10n.errorGeneric,
                onRetry: () => ref
                  ..invalidate(feedTypesProvider)
                  ..invalidate(feedCitiesProvider),
              ),
            );
          } else if (!types.hasValue || !cities.hasValue) {
            body = const Center(child: CircularProgressIndicator(color: JColors.ember));
          } else {
            body = AbsorbPointer(absorbing: _busy, child: _form(context, types.value!, cities.value!));
          }
      }
    }

    final dirty = _isDirty(m);
    return PopScope(
      canPop: !_busy && !dirty,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !_busy) unawaited(_handleBack(m));
      },
      child: Scaffold(
        body: SafeArea(
          bottom: false,
          child: Column(
            children: [
              feedPageHeader(context, l10n.feedSellerTitle, onBack: _busy ? () {} : () => unawaited(_handleBack(m))),
              Expanded(child: body),
            ],
          ),
        ),
      ),
    );
  }

  Widget _form(BuildContext context, List<FeedType> types, List<String> cities) {
    final l10n = AppLocalizations.of(context);
    final errors = _submitted ? _errors(l10n) : const <String, String>{};
    if (_againCity case final c?) {
      _city.set(c, cities);
      _againCity = null;
    }
    final doc = _doc;
    void edit() => setState(() {});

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
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: JSpace.s8,
            children: [
              Text(l10n.feedSellerHeading, style: JText.h1),
              Text(l10n.feedSellerIntro, style: JText.bodyM.copyWith(color: JColors.ink2)),
            ],
          ),
          JTextField(
            controller: _name,
            label: l10n.feedBusinessNameLabel,
            placeholder: l10n.feedBusinessNamePlaceholder,
            helperText: l10n.feedBusinessNameHint,
            errorText: errors['businessName'],
            inputFormatters: [LengthLimitingTextInputFormatter(100)],
            onChanged: (_) => edit(),
          ),
          JTextField(
            controller: _cr,
            label: l10n.feedCrLabel,
            placeholder: l10n.feedCrPlaceholder,
            helperText: l10n.feedCrHint,
            errorText: errors['crNumber'],
            keyboardType: TextInputType.number,
            inputFormatters: const [JDigitsFormatter(10)],
            onChanged: (_) => edit(),
          ),
          _city.group(l10n, cities, onEdit: setState, error: errors['city']),
          FeedFieldGroup(
            label: l10n.feedSellerTypesLabel,
            error: errors['typeIds'],
            child: feedChips([
              for (final t in types)
                JChip(
                  label: t.name.of(l10n.localeName),
                  selected: _typeIds.contains(t.id),
                  onTap: () => setState(() => _typeIds.contains(t.id) ? _typeIds.remove(t.id) : _typeIds.add(t.id)),
                ),
            ]),
          ),
          FeedFieldGroup(
            label: l10n.feedCrPhotoLabel,
            child: doc == null
                ? JUploadTile(label: l10n.feedCrUpload, width: double.infinity, onTap: _pickDoc)
                : _FileRow(text: l10n.feedFileInfo(doc.name, doc.size), onTap: _pickDoc),
          ),
          JTextField(
            controller: _notes,
            label: l10n.feedSellerNotesLabel,
            placeholder: l10n.feedSellerNotesPlaceholder,
            maxLines: 3,
            inputFormatters: [LengthLimitingTextInputFormatter(500)],
            onChanged: (_) => edit(),
          ),
          JButton(
            label: l10n.feedSendApplication,
            expand: true,
            loading: _busy,
            onPressed: !_submitted || errors.isEmpty ? _submit : null,
          ),
        ],
      ),
    );
  }
}

/// Figma's uploaded-file row: file-text, «name · size», a success check. A tap picks another image.
class _FileRow extends StatelessWidget {
  const _FileRow({required this.text, required this.onTap});

  final String text;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(JSpace.s12),
        decoration: BoxDecoration(
          color: JColors.paper,
          borderRadius: BorderRadius.circular(JRadius.md),
          border: Border.all(color: JColors.line),
        ),
        child: Row(
          spacing: JSpace.s12,
          children: [
            const Icon(JIcons.fileText, size: 24, color: JColors.ink),
            Expanded(child: Text(text, style: JText.bodyM)),
            const Icon(JIcons.checkCircleFill, size: 24, color: JColors.success),
          ],
        ),
      ),
    ),
  );
}
