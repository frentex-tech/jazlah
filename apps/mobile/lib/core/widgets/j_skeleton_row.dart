import 'package:flutter/material.dart';
import 'package:jazlah/app/theme/theme.dart';

/// Figma `Skeleton row`: loading placeholder for a list row.
/// The spec packs the thumb and lines toward the end (left in Arabic); reproduced as is.
/// Feed loading cards use `thumb: 96, bars: [180, 140, 100], crossAxisAlignment: CrossAxisAlignment.start`.
class JSkeletonRow extends StatelessWidget {
  const JSkeletonRow({
    super.key,
    this.thumb = 64,
    this.bars = const [160, 110],
    this.crossAxisAlignment = CrossAxisAlignment.center,
  });

  /// Square thumb side.
  final double thumb;

  /// Bar widths, top to bottom; each shrinks if the row is too narrow.
  final List<double> bars;

  /// Vertical alignment of thumb and bars (Figma `Skeleton row` centers; feed cards align top).
  final CrossAxisAlignment crossAxisAlignment;

  @override
  Widget build(BuildContext context) {
    Widget bar(double width) => Container(
      width: width,
      height: 12,
      decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.pill)),
    );
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(JSpace.s12),
      decoration: BoxDecoration(
        color: JColors.paper,
        borderRadius: BorderRadius.circular(JRadius.md),
        border: Border.all(color: JColors.line),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.end,
        crossAxisAlignment: crossAxisAlignment,
        children: [
          Container(
            width: thumb,
            height: thumb,
            decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.sm)),
          ),
          const SizedBox(width: JSpace.s12),
          // Flexible: the 160 bar shrinks on a 320pt screen instead of overflowing.
          Flexible(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (final (i, w) in bars.indexed) ...[if (i > 0) const SizedBox(height: JSpace.s8), bar(w)],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
