import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Opens «تصفية الإعلانات» (Figma 131-49197 … 131-49916); resolves to the new filters, or null when dismissed.
Future<FeedListingFilters?> showFeedFilterSheet(BuildContext context, FeedListingFilters filters) =>
    showJBottomSheet<FeedListingFilters>(
      context,
      title: AppLocalizations.of(context).feedFiltersTitle,
      useRootNavigator: true,
      builder: (_) => FeedFilterSheet(filters: filters),
    );

/// How many listings the draft finds (`totalCount` of a one-item page), for «عرض N إعلانًا».
final FutureProviderFamily<int, FeedListingFilters> feedFilterCountProvider = FutureProvider.autoDispose
    .family<int, FeedListingFilters>((ref, f) async {
      final page = await ref.watch(feedRepositoryProvider).listings(f.copyWith(sort: FeedSort.newest), limit: 1);
      return page.totalCount ?? page.items.length;
    }, retry: (_, _) => null);

/// Price chips in riyals, ascending (min, max), sent as inclusive halalas.
const List<(int?, int?)> _bands = [(null, 50), (50, 100), (100, null)];

int? _min(int? riyals) => riyals == null ? null : (riyals == 100 ? 10001 : riyals * 100);
int? _max(int? riyals) => riyals == null ? null : (riyals == 50 ? 4999 : riyals * 100);

/// Type (with «الكل»), city and price chips (tap again to clear), delivery only, the live count.
class FeedFilterSheet extends StatefulWidget {
  const FeedFilterSheet({required this.filters, super.key});

  final FeedListingFilters filters;

  @override
  State<FeedFilterSheet> createState() => _FeedFilterSheetState();
}

class _FeedFilterSheetState extends State<FeedFilterSheet> {
  late FeedListingFilters _draft = widget.filters;
  int? _count;

  void _set(FeedListingFilters f) => setState(() => _draft = f);

  bool get _filtered =>
      _draft.typeId != null ||
      _draft.city != null ||
      _draft.priceMin != null ||
      _draft.priceMax != null ||
      _draft.deliveryAvailable;

  Widget _group(String label, List<Widget> chips) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Text(label, style: JText.labelM),
      const SizedBox(height: JSpace.s8),
      // Packed to the end edge as drawn (F-14, Figma 131-49197 … 131-49916).
      Wrap(spacing: JSpace.s8, runSpacing: JSpace.s8, alignment: WrapAlignment.end, children: chips),
    ],
  );

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Consumer(
      builder: (context, ref, _) {
        final draft = _draft;
        final types = ref.watch(feedTypesProvider).value ?? const <FeedType>[];
        final cities = ref.watch(feedCitiesProvider).value ?? const <String>[];
        final count = ref.watch(feedFilterCountProvider(draft));
        // Keeps the last number while the next one loads (Figma 131-49736).
        if (count.hasValue) _count = count.value;
        final failed = count.hasError && !count.isLoading;
        String band(int? min, int? max) => min == null
            ? l10n.feedPriceUnder(max!)
            : max == null
            ? l10n.feedPriceOver(min)
            : l10n.feedPriceBetween(min, max);
        // The whole sheet stays within ~85% of the screen: the grip, title and padding above this take ~120 (F-7).
        final maxHeight = MediaQuery.sizeOf(context).height * 0.85 - 120 - MediaQuery.viewPaddingOf(context).bottom;
        return ConstrainedBox(
          constraints: BoxConstraints(maxHeight: maxHeight),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Flexible(
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _group(l10n.feedTypeLabel, [
                        JChip(
                          label: l10n.seeAll,
                          selected: draft.typeId == null,
                          onTap: () => _set(draft.copyWith(typeId: null)),
                        ),
                        for (final t in types)
                          JChip(
                            label: t.name.of(context.lang),
                            selected: draft.typeId == t.id,
                            onTap: () => _set(draft.copyWith(typeId: t.id)),
                          ),
                      ]),
                      const SizedBox(height: JSpace.s16),
                      _group(l10n.feedCityLabel, [
                        for (final c in cities)
                          JChip(
                            label: c,
                            selected: draft.city == c,
                            onTap: () => _set(draft.copyWith(city: draft.city == c ? null : c)),
                          ),
                      ]),
                      const SizedBox(height: JSpace.s16),
                      _group(l10n.feedFilterPrice, [
                        for (final (min, max) in _bands)
                          Builder(
                            builder: (_) {
                              final on = draft.priceMin == _min(min) && draft.priceMax == _max(max);
                              return JChip(
                                label: band(min, max),
                                selected: on,
                                onTap: () => _set(
                                  draft.copyWith(priceMin: on ? null : _min(min), priceMax: on ? null : _max(max)),
                                ),
                              );
                            },
                          ),
                      ]),
                      const SizedBox(height: JSpace.s16),
                      Align(
                        alignment: AlignmentDirectional.centerEnd,
                        child: JSwitch(
                          checked: draft.deliveryAvailable,
                          label: l10n.feedDeliveryOnly,
                          onChanged: (v) => _set(draft.copyWith(deliveryAvailable: v)),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              // Right above the button and never scrolled away, whatever the chip count (Figma 131-49375, 131-49916).
              if (failed) ...[const SizedBox(height: JSpace.s16), JNotice(l10n.feedCountError)],
              if (_filtered) ...[
                const SizedBox(height: JSpace.s16),
                JButton(
                  label: l10n.feedClearFilters,
                  variant: JButtonVariant.ghost,
                  expand: true,
                  onPressed: () => _set(FeedListingFilters(q: draft.q, near: draft.near, sort: draft.sort)),
                ),
              ],
              const SizedBox(height: JSpace.s16),
              if (failed)
                JButton(
                  label: l10n.retry,
                  expand: true,
                  onPressed: () => ref.invalidate(feedFilterCountProvider(draft)),
                )
              else
                JButton(
                  label: _count == null ? l10n.searchShowResults : l10n.feedShowCount(_count!),
                  expand: true,
                  loading: count.isLoading,
                  onPressed: _count == 0 ? null : () => Navigator.of(context).pop(draft),
                ),
            ],
          ),
        );
      },
    );
  }
}
