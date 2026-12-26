import 'package:flutter/material.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_format.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The browse card (Figma 131-48754 «إعلانات قريبة منك»): cover, title, «city · km», price per unit, type badge.
class FeedListingCard extends StatelessWidget {
  const FeedListingCard({required this.listing, super.key, this.onTap});

  final FeedListing listing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final l = listing;
    final km = feedDistance(l10n, l.distanceKm);
    return Material(
      color: JColors.paper,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(JRadius.md),
        side: const BorderSide(color: JColors.line),
      ),
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(JSpace.s12),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(JRadius.sm),
                child: SizedBox.square(dimension: 96, child: CatalogImage(l.images.firstOrNull?.url)),
              ),
              const SizedBox(width: JSpace.s12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(l.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: JText.h3),
                    const SizedBox(height: JSpace.s4),
                    Text(
                      km == null ? l.city : l10n.feedJoin(feedIsolate(l.city), km),
                      style: JText.bodyM.copyWith(color: JColors.ink2),
                    ),
                    const SizedBox(height: JSpace.s4),
                    Text(
                      feedPrice(l10n, l.priceHalalasPerUnit, l.unit, l.unitWeightKg),
                      style: JText.labelM.copyWith(color: JColors.brand),
                    ),
                    const SizedBox(height: JSpace.s4),
                    JBadge(label: l.type.name.of(context.lang), size: JBadgeSize.s),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// The loading card (Figma 131-48812).
class FeedCardSkeleton extends StatelessWidget {
  const FeedCardSkeleton({super.key});

  @override
  Widget build(BuildContext context) =>
      const JSkeletonRow(thumb: 96, bars: [180, 140, 100], crossAxisAlignment: CrossAxisAlignment.start);
}
