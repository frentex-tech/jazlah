import 'package:flutter/material.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/j_icons.dart';

/// Figma `Product card`: image, vendor, title, subtitle, optional badge, price and an add button;
/// default / unavailable. Width and height come from the parent (a grid cell); the photo takes the
/// height the text does not need, so a card never ends in an empty band.
/// [price] and [currency] are display strings formatted by the caller.
class JProductCard extends StatelessWidget {
  const JProductCard({
    required this.image,
    required this.vendor,
    required this.title,
    required this.price,
    required this.currency,
    required this.addLabel,
    super.key,
    this.subtitle,
    this.badge,
    this.rating,
    this.points,
    this.available = true,
    this.onTap,
    this.onAdd,
  });

  /// The photo (any widget; it is clipped to the card and fills the spare height).
  final Widget image;
  final String vendor;
  final String title;
  final String? subtitle;
  final Widget? badge;

  /// The average stars («4.8») after the vendor; null hides them.
  final String? rating;

  /// The loyalty points line under the price («تكسب 98 نقطة»); null hides it.
  final String? points;
  final String price;
  final String currency;

  /// Semantics label of the icon-only add button.
  final String addLabel;
  final bool available;
  final VoidCallback? onTap;
  final VoidCallback? onAdd;

  @override
  Widget build(BuildContext context) {
    final strong = available ? JColors.ink : JColors.ink2;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Container(
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: JColors.paper,
          borderRadius: BorderRadius.circular(JRadius.md),
          border: Border.all(color: JColors.line),
          boxShadow: JShadows.card,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(child: image),
            Padding(
              padding: const EdgeInsets.all(JSpace.s12),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(JIcons.storefront, size: 14, color: JColors.ink2),
                      const SizedBox(width: JSpace.s4),
                      Flexible(
                        child: Text(
                          vendor,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: JText.caption.copyWith(color: JColors.ink2),
                        ),
                      ),
                      if (rating != null) ...[
                        const SizedBox(width: JSpace.s8),
                        const Icon(JIcons.starFill, size: 14, color: JColors.goldText),
                        const SizedBox(width: JSpace.s4),
                        Text(rating!, style: JText.caption.copyWith(color: JColors.ink2)),
                      ],
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    title,
                    // Two lines at most: the photo gives up the room, so a long name is not cut.
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: JText.labelM.copyWith(color: strong),
                  ),
                  if (subtitle != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      subtitle!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: JText.bodyM.copyWith(color: JColors.ink2),
                    ),
                  ],
                  if (badge != null) ...[const SizedBox(height: 6), badge!],
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Expanded(
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            // A long price («1,600.00») shrinks to fit instead of being cut.
                            Flexible(
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: AlignmentDirectional.centerStart,
                                child: Text(price, maxLines: 1, style: JText.h3.copyWith(color: strong)),
                              ),
                            ),
                            const SizedBox(width: JSpace.s4),
                            Text(currency, style: JText.caption.copyWith(color: JColors.ink2)),
                          ],
                        ),
                      ),
                      Semantics(
                        button: true,
                        enabled: available && onAdd != null,
                        label: addLabel,
                        excludeSemantics: true,
                        child: GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: available ? onAdd : null,
                          child: Container(
                            width: 36,
                            height: 36,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: available ? JColors.ember : JColors.sand,
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              JIcons.plus,
                              size: 20,
                              color: available ? JColors.paper : JColors.mutedSoft,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (points != null)
                    Text(
                      points!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: JText.caption.copyWith(color: JColors.goldText),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
