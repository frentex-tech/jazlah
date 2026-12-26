import 'package:flutter/material.dart';
import 'package:jazlah/app/theme/theme.dart';

/// Figma `Tabs`: hugging tabs packed at the start (right in RTL). When they don't fit, each tab gets a share of the
/// width in proportion to its text (less padding, nothing cut); it scrolls sideways only if the text alone is too wide.
class JTabs extends StatelessWidget {
  const JTabs({required this.labels, required this.selected, required this.onSelected, super.key});

  /// Shown as given (the caller adds counts, e.g. «منشورة (3)»).
  final List<String> labels;
  final int selected;
  final ValueChanged<int> onSelected;

  static const double _gap = JSpace.s4;
  static const double _pad = JSpace.s16;

  @override
  Widget build(BuildContext context) {
    final scaler = MediaQuery.textScalerOf(context);
    final direction = Directionality.of(context);
    // iOS Bold Text draws the labels bold: measure them that way.
    final bold = MediaQuery.boldTextOf(context);
    double widthOf(String label) {
      final p = TextPainter(
        text: TextSpan(
          text: label,
          style: bold ? JText.labelM.copyWith(fontWeight: FontWeight.bold) : JText.labelM,
        ),
        textDirection: direction,
        textScaler: scaler,
        maxLines: 1,
      )..layout();
      final w = p.width.ceilToDouble();
      p.dispose();
      return w;
    }

    final widths = labels.map(widthOf).toList();
    final text = widths.fold<double>(0, (a, b) => a + b);
    final gaps = _gap * (labels.length - 1);
    return LayoutBuilder(
      builder: (context, c) {
        final hug = text + gaps + 2 * _pad * labels.length;
        if (!c.hasBoundedWidth || hug <= c.maxWidth || text + gaps > c.maxWidth) {
          return SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(spacing: _gap, children: [for (var i = 0; i < labels.length; i++) _tab(i, _pad)]),
          );
        }
        return Row(
          spacing: _gap,
          children: [
            for (var i = 0; i < labels.length; i++) Expanded(flex: (widths[i] * 10).round(), child: _tab(i, 0)),
          ],
        );
      },
    );
  }

  Widget _tab(int i, double pad) => Semantics(
    button: true,
    selected: i == selected,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => onSelected(i),
      child: Container(
        height: 48,
        padding: EdgeInsetsDirectional.symmetric(horizontal: pad),
        child: IntrinsicWidth(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                labels[i],
                maxLines: 1,
                textAlign: TextAlign.center,
                style: JText.labelM.copyWith(color: i == selected ? JColors.ember : JColors.ink2),
              ),
              ColoredBox(
                color: i == selected ? JColors.ember : JColors.line,
                child: SizedBox(height: i == selected ? 3 : 1),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}
