import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/adha/presentation/adha_selection.dart';
import 'package:jazlah/features/adha/presentation/adha_widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart' show adhaSlotFits, adhaSlotText, dayText;
import 'package:jazlah/l10n/app_localizations.dart';

/// «يوم الذبح» (Figma 62-OCC-DES-1 "4. day picker" and "5. cut restrictions") for a vendor, and its product when
/// known, behind `adha`: a day, its slot, and a cut the day allows. «متابعة» stores the choice in
/// [adhaSelectionProvider] and pops with it.
class AdhaDayScreen extends ConsumerStatefulWidget {
  const AdhaDayScreen({required this.vendorId, super.key, this.productId, this.quantity = 1});

  final String vendorId;
  final String? productId;

  /// The carcasses the product page asks for: a slot with fewer left cannot be picked (§4.3).
  final int quantity;

  @override
  ConsumerState<AdhaDayScreen> createState() => _AdhaDayScreenState();
}

class _AdhaDayScreenState extends ConsumerState<AdhaDayScreen> {
  String? _date;
  String? _slotId;
  String? _cutId;

  AdhaDaysQuery get _query => (vendorId: widget.vendorId, productId: widget.productId);

  @override
  void initState() {
    super.initState();
    // Reopened: the last choice for this product stays picked.
    final last = ref.read(adhaSelectionProvider);
    if (last != null && last.vendorId == widget.vendorId && last.productId == widget.productId) {
      _date = last.date;
      _slotId = last.slotId;
      _cutId = last.cutId;
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final days = ref.watch(adhaDaysProvider(_query));
    final list = days.value?.days ?? const <AdhaDay>[];
    // A choice that is no longer available (reloaded counts) is dropped.
    final day = list.where((d) => d.date == _date && d.isAvailable).firstOrNull;
    final slot = day?.slots.where((s) => s.id == _slotId && adhaSlotFits(s, widget.quantity)).firstOrNull;
    final cut = day?.cuts.where((c) => c.cutId == _cutId && c.available).firstOrNull;
    final ready = day != null && slot != null && (day.cuts.isEmpty || cut != null);
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            JAppHeader.page(title: l10n.adhaDayTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(
              child: days.when(
                loading: () => ListView(
                  padding: const EdgeInsets.all(JSpace.s16),
                  children: [
                    for (var i = 0; i < 3; i++) ...[
                      if (i > 0) const SizedBox(height: JSpace.s12),
                      const JSkeletonRow(),
                    ],
                  ],
                ),
                error: (e, _) => ListView(
                  padding: const EdgeInsets.all(JSpace.s16),
                  children: [
                    CatalogErrorPanel(
                      error: e,
                      title: l10n.adhaDaysError,
                      body: l10n.adhaErrorBody,
                      onRetry: () => ref.invalidate(adhaDaysProvider(_query)),
                    ),
                  ],
                ),
                // No «ذكّرني»: no endpoint for it (not-built-yet.md).
                data: (v) => v.days.isEmpty
                    ? Center(
                        child: JEmptyState(
                          kind: JEmptyStateKind.orders,
                          title: l10n.adhaDaysEmptyTitle,
                          body: l10n.adhaDaysEmptyBody,
                        ),
                      )
                    : _list(v.days, day, slot, cut),
              ),
            ),
            if (days.hasValue && list.isNotEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(JSpace.s16, JSpace.s8, JSpace.s16, JSpace.s16),
                child: JButton(
                  label: l10n.adhaContinue,
                  expand: true,
                  onPressed: ready ? () => _done(day, slot, cut) : null,
                ),
              ),
          ],
        ),
      ),
    );
  }

  void _done(AdhaDay day, AdhaSlot slot, AdhaCut? cut) {
    final s = AdhaSelection(
      vendorId: widget.vendorId,
      productId: widget.productId,
      date: day.date,
      slotId: slot.id,
      slotStart: slot.start,
      slotEnd: slot.end,
      cutId: cut?.cutId,
    );
    ref.read(adhaSelectionProvider.notifier).set(s);
    context.pop(s);
  }

  Widget _list(List<AdhaDay> days, AdhaDay? day, AdhaSlot? slot, AdhaCut? cut) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    const gap = SizedBox(height: JSpace.s12);
    return ListView(
      padding: const EdgeInsets.all(JSpace.s16),
      children: [
        Text(l10n.adhaDayQuestion, style: JText.h3),
        for (final d in days) ...[
          gap,
          AdhaOption(
            icon: JIcons.calendarBlank,
            title: '${d.label.of(lang)} · ${dayText(context, d.day)}',
            subtitle: [
              l10n.adhaHijriDay(d.hijriDay),
              if (d.isAvailable)
                l10n.adhaRemaining(d.remaining)
              else
                d.remaining == 0 ? l10n.adhaFull : l10n.adhaPhaseClosed,
            ].join(' · '),
            selected: d.date == day?.date,
            onTap: d.isAvailable
                ? () => setState(() {
                    if (_date == d.date) return;
                    // A new day: its own slots and cuts, picked again (a single open slot is picked for you).
                    _date = d.date;
                    final open = d.slots.where((s) => adhaSlotFits(s, widget.quantity)).toList();
                    _slotId = open.length == 1 ? open.single.id : null;
                    if (!d.cuts.any((c) => c.cutId == _cutId && c.available)) _cutId = null;
                  })
                : null,
          ),
        ],
        if (day != null) ...[
          gap,
          Wrap(
            spacing: JSpace.s8,
            runSpacing: JSpace.s8,
            children: [
              for (final s in day.slots)
                JChip(
                  label: [adhaSlotText(l10n, s.start, s.end), if (!s.isAvailable) l10n.adhaFull].join(' · '),
                  selected: s.id == slot?.id,
                  onTap: adhaSlotFits(s, widget.quantity) ? () => setState(() => _slotId = s.id) : null,
                ),
            ],
          ),
          if (day.cuts.isNotEmpty) ...[
            gap,
            Text(l10n.adhaCutsTitle, style: JText.h3),
            for (final c in day.cuts) ...[
              gap,
              AdhaOption(
                icon: JIcons.squaresFour,
                title: c.name.of(lang),
                subtitle: c.available ? null : c.unavailableReason?.of(lang),
                selected: c.cutId == cut?.cutId,
                onTap: c.available ? () => setState(() => _cutId = c.cutId) : null,
              ),
            ],
          ],
        ],
        gap,
        AdhaNote(kind: AdhaNoteKind.info, title: l10n.adhaDaysNoteTitle, body: l10n.adhaDaysNoteBody),
      ],
    );
  }
}
